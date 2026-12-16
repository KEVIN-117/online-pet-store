import { Controller, Get, INestApplication, UseGuards } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/core/prisma/prisma.service';
import { AuthDao } from '../src/modules/auth/dao/auth.dao';
import { TokenService } from '../src/modules/auth/domain/token.service';
import { JwtAuthGuard } from '../src/modules/auth/guards/jwt-auth.guard';
import {
  PermissionsGuard,
  RequirePermissions,
} from '../src/modules/auth/guards/permissions.guard';
import {
  BASE_ROLES,
  BASE_ROLE_PERMISSIONS,
} from '../src/modules/auth/domain/rbac-seed';

@Controller('v1/test-rbac')
class TestRbacController {
  @Get('admin-only')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('roles:manage')
  adminOnly() {
    return { ok: true };
  }
}

interface StoredUser {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  active: boolean;
  permissionVersion: number;
  roles: string[];
}

interface StoredRefreshToken {
  id: number;
  userId: number;
  tokenHash: string;
  familyId: string;
  expiresAt: Date;
  revokedAt: Date | null;
}

function createInMemoryAuthDao() {
  let nextUserId = 1;
  let nextTokenId = 1;
  const users = new Map<number, StoredUser>();
  const tokens = new Map<string, StoredRefreshToken>();

  return {
    ensureBaseRbacSeed: jest.fn(async () => undefined),
    findRoleBySlug: jest.fn(async (slug: string) => {
      const idx = BASE_ROLES.findIndex((r) => r.slug === slug);
      if (idx === -1) return null;
      const role = BASE_ROLES[idx];
      return {
        id: idx + 1,
        slug: role.slug,
        name: role.name,
        isSystem: role.isSystem,
        active: true,
      };
    }),
    findUserByEmail: jest.fn(async (email: string) => {
      for (const user of users.values()) {
        if (user.email === email) return { ...user };
      }
      return null;
    }),
    findUserById: jest.fn(async (id: number) => {
      const user = users.get(id);
      return user ? { ...user } : null;
    }),
    createUserWithRole: jest.fn(
      async (input: {
        name: string;
        email: string;
        passwordHash: string;
        roleId: number;
      }) => {
        const role = BASE_ROLES[input.roleId - 1];
        const user: StoredUser = {
          id: nextUserId++,
          name: input.name,
          email: input.email,
          passwordHash: input.passwordHash,
          active: true,
          permissionVersion: 1,
          roles: [role ? role.slug : 'customer'],
        };
        users.set(user.id, user);
        return { ...user };
      },
    ),
    getUserAuthContext: jest.fn(async (userId: number) => {
      const user = users.get(userId);
      if (!user) return null;
      const permissions = Array.from(
        new Set(
          user.roles.flatMap((slug) => BASE_ROLE_PERMISSIONS[slug] ?? []),
        ),
      ).sort();
      return {
        id: user.id,
        name: user.name,
        email: user.email,
        active: user.active,
        permissionVersion: user.permissionVersion,
        roles: [...user.roles],
        permissions,
      };
    }),
    createRefreshToken: jest.fn(
      async (input: {
        userId: number;
        tokenHash: string;
        familyId: string;
        expiresAt: Date;
      }) => {
        const token: StoredRefreshToken = {
          id: nextTokenId++,
          userId: input.userId,
          tokenHash: input.tokenHash,
          familyId: input.familyId,
          expiresAt: input.expiresAt,
          revokedAt: null,
        };
        tokens.set(token.tokenHash, token);
      },
    ),
    findRefreshTokenByHash: jest.fn(async (tokenHash: string) => {
      const found = tokens.get(tokenHash);
      return found ? { ...found } : null;
    }),
    rotateRefreshToken: jest.fn(
      async (input: {
        oldTokenId: number;
        userId: number;
        newTokenHash: string;
        familyId: string;
        expiresAt: Date;
      }): Promise<boolean> => {
        let updated = false;
        for (const t of tokens.values()) {
          if (t.id === input.oldTokenId && t.revokedAt === null) {
            t.revokedAt = new Date();
            updated = true;
          }
        }
        if (!updated) {
          return false;
        }
        tokens.set(input.newTokenHash, {
          id: nextTokenId++,
          userId: input.userId,
          tokenHash: input.newTokenHash,
          familyId: input.familyId,
          expiresAt: input.expiresAt,
          revokedAt: null,
        });
        return true;
      },
    ),
    revokeRefreshTokenByHash: jest.fn(
      async (userId: number, tokenHash: string) => {
        const found = tokens.get(tokenHash);
        if (found && found.userId === userId && !found.revokedAt) {
          found.revokedAt = new Date();
        }
      },
    ),
    revokeRefreshTokenFamily: jest.fn(async (familyId: string) => {
      for (const t of tokens.values()) {
        if (t.familyId === familyId && !t.revokedAt) {
          t.revokedAt = new Date();
        }
      }
    }),
    revokeAllUserRefreshTokens: jest.fn(async (userId: number) => {
      for (const t of tokens.values()) {
        if (t.userId === userId && !t.revokedAt) {
          t.revokedAt = new Date();
        }
      }
    }),
  };
}

function extractRefreshCookie(
  setCookieHeader: string[] | string | undefined,
): string {
  const list = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : setCookieHeader
      ? [setCookieHeader]
      : [];
  const match = list.find((c) => c.startsWith('refresh_token='));
  if (!match) return '';
  return match.split(';')[0];
}

describe('Auth & RBAC (/api/v1/auth) (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const inMemoryDao = createInMemoryAuthDao();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [TestRbacController],
    })
      .overrideProvider(PrismaService)
      .useValue({ onModuleDestroy: jest.fn() })
      .overrideProvider(AuthDao)
      .useValue(inMemoryDao)
      .overrideProvider(TokenService)
      .useValue(new TokenService('test-e2e-jwt-secret-32-chars-min!!'))
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  it('C1, C2, C3, C4: register, correo duplicado 422, password 7 chars 422, ignora role, login inválido 422', async () => {
    // C3: password de 7 caracteres -> 422
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        name: 'Ana Pérez',
        email: 'ana@petshop.local',
        password: '1234567',
        passwordConfirmation: '1234567',
      })
      .expect(422);

    // C4: registro válido intentando inyectar role: super_admin -> 201 solo con customer
    const registerRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        name: 'Ana Pérez',
        email: 'ana@petshop.local',
        password: 'Password123!',
        passwordConfirmation: 'Password123!',
        role: 'super_admin',
        roles: ['super_admin'],
      })
      .expect(201);

    expect(registerRes.body.accessToken).toBeTruthy();
    expect(registerRes.body.user.roles).toEqual(['customer']);
    expect(registerRes.body.user.permissions).toContain('cart:manage:own');
    expect(extractRefreshCookie(registerRes.headers['set-cookie'])).toMatch(
      /^refresh_token=.+/,
    );

    // C2: correo ya registrado -> 422 con mensaje exacto
    const dupRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        name: 'Otra Ana',
        email: 'ANA@petshop.local',
        password: 'Password123!',
        passwordConfirmation: 'Password123!',
      })
      .expect(422);

    expect(dupRes.body.errors.email).toContain(
      'Este correo ya está registrado.',
    );

    // C1: login con credenciales inválidas -> 422 con mensaje exacto
    const invalidLoginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'ana@petshop.local',
        password: 'WrongPassword!',
      })
      .expect(422);

    expect(invalidLoginRes.body.message).toBe(
      'Las credenciales no coinciden con nuestros registros.',
    );
  });

  it('C5, C6, C7, C8: 401 sin sesión, 403 sin permiso, /me 200, /refresh rotación + detección de reuso, /logout 204', async () => {
    // C5: sin sesión -> 401 en /me y /logout
    await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);
    await request(app.getHttpServer()).post('/api/v1/auth/logout').expect(401);

    // Registro + cookie
    const registerRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        name: 'Luis Gómez',
        email: 'luis@petshop.local',
        password: 'Password123!',
        passwordConfirmation: 'Password123!',
      })
      .expect(201);

    const accessToken = registerRes.body.accessToken as string;
    const cookie1 = extractRefreshCookie(registerRes.headers['set-cookie']);

    // /me con Bearer válido -> 200
    const meRes = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(meRes.body.email).toBe('luis@petshop.local');
    expect(meRes.body.roles).toEqual(['customer']);

    // C6: customer intenta acceder a ruta con @RequirePermissions('roles:manage') -> 403
    await request(app.getHttpServer())
      .get('/api/v1/test-rbac/admin-only')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(403);

    // CSRF Origin check: origen no autorizado en /auth/refresh -> 403
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Origin', 'https://evil.example')
      .set('Cookie', [cookie1])
      .expect(403);

    // C7: refresh rota el token (con origen permitido)
    const refreshRes = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Origin', 'http://localhost:3000')
      .set('Cookie', [cookie1])
      .expect(200);

    const cookie2 = extractRefreshCookie(refreshRes.headers['set-cookie']);
    expect(cookie2).toBeTruthy();
    expect(cookie2).not.toBe(cookie1);

    // C7: reuso del token viejo revocado -> 401 y revoca familia (cookie2 también queda inválida)
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', [cookie1])
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', [cookie2])
      .expect(401);

    // Login nuevo + C8 logout
    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'luis@petshop.local',
        password: 'Password123!',
      })
      .expect(200);

    const loginToken = loginRes.body.accessToken as string;
    const loginCookie = extractRefreshCookie(loginRes.headers['set-cookie']);

    const logoutRes = await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${loginToken}`)
      .set('Cookie', [loginCookie])
      .expect(204);

    expect(String(logoutRes.headers['set-cookie'])).toContain(
      'refresh_token=;',
    );
    expect(String(logoutRes.headers['set-cookie'])).toContain('Max-Age=0');

    // Después de logout el refresh token ya no sirve -> 401
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', [loginCookie])
      .expect(401);
  });

  it('C9: aplica rate limit (429) tras exceder intentos en /api/v1/auth/login', async () => {
    let lastStatus = 0;
    for (let i = 0; i < 7; i++) {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          email: 'rate@petshop.local',
          password: 'WrongPassword!',
        });
      lastStatus = res.status;
      if (lastStatus === 429) break;
    }
    expect(lastStatus).toBe(429);
  });
});

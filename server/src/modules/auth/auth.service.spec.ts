import {
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { CartService } from '../cart/cart.service';
import { AuthService } from './auth.service';
import { AuthDao } from './dao/auth.dao';
import { PasswordService } from './domain/password.service';
import { TokenService } from './domain/token.service';
import { RbacCacheService } from './services/rbac-cache.service';
import { hashRefreshToken } from './domain/auth.domain';

describe('AuthService', () => {
  let service: AuthService;
  let dao: jest.Mocked<AuthDao>;
  let passwordService: PasswordService;
  let tokenService: TokenService;
  let rbacCache: RbacCacheService;
  let cartService: jest.Mocked<Pick<CartService, 'mergeGuestCartIntoUserCart'>>;

  beforeEach(() => {
    dao = {
      findUserByEmail: jest.fn(),
      findUserById: jest.fn(),
      createUserWithRole: jest.fn(),
      findRoleBySlug: jest.fn(),
      ensureBaseRbacSeed: jest.fn(),
      getUserAuthContext: jest.fn(),
      createRefreshToken: jest.fn(),
      findRefreshTokenByHash: jest.fn(),
      rotateRefreshToken: jest.fn(),
      revokeRefreshTokenByHash: jest.fn(),
      revokeRefreshTokenFamily: jest.fn(),
      revokeAllUserRefreshTokens: jest.fn(),
    } as unknown as jest.Mocked<AuthDao>;

    passwordService = new PasswordService();
    tokenService = new TokenService('test-jwt-secret-32-chars-minimum!!');
    rbacCache = new RbacCacheService(dao);
    cartService = {
      mergeGuestCartIntoUserCart: jest.fn().mockResolvedValue(undefined),
    };
    service = new AuthService(
      dao,
      passwordService,
      tokenService,
      rbacCache,
      cartService as unknown as CartService,
    );
  });

  it('C2: rechaza registro con correo ya registrado devolviendo 422 y mensaje exacto', async () => {
    dao.findUserByEmail.mockResolvedValueOnce({
      id: 1,
      name: 'Ana',
      email: 'ana@petshop.local',
      passwordHash: 'hash',
      active: true,
      permissionVersion: 1,
    });

    await expect(
      service.register({
        name: 'Otra Ana',
        email: 'ana@petshop.local',
        password: 'Password123!',
        passwordConfirmation: 'Password123!',
      }),
    ).rejects.toThrow(UnprocessableEntityException);

    dao.findUserByEmail.mockResolvedValueOnce({
      id: 1,
      name: 'Ana',
      email: 'ana@petshop.local',
      passwordHash: 'hash',
      active: true,
      permissionVersion: 1,
    });

    try {
      await service.register({
        name: 'Otra Ana',
        email: 'ana@petshop.local',
        password: 'Password123!',
        passwordConfirmation: 'Password123!',
      });
    } catch (err) {
      const response = (err as UnprocessableEntityException).getResponse() as {
        statusCode: number;
        errors: Record<string, string[]>;
      };
      expect(response.statusCode).toBe(422);
      expect(response.errors.email).toContain(
        'Este correo ya está registrado.',
      );
    }
  });

  it('C4: registra con Argon2id, asigna siempre rol customer y emite JWT sin claim roles', async () => {
    dao.findUserByEmail.mockResolvedValueOnce(null);
    dao.ensureBaseRbacSeed.mockResolvedValueOnce(undefined);
    dao.findRoleBySlug.mockResolvedValueOnce({
      id: 1,
      slug: 'customer',
      name: 'Cliente',
      isSystem: true,
      active: true,
    });
    dao.createUserWithRole.mockImplementationOnce(async (input) => ({
      id: 10,
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
      active: true,
      permissionVersion: 1,
    }));
    dao.getUserAuthContext.mockResolvedValueOnce({
      id: 10,
      name: 'Ana Pérez',
      email: 'ana@petshop.local',
      active: true,
      permissionVersion: 1,
      roles: ['customer'],
      permissions: ['cart:manage:own', 'orders:create:own', 'orders:read:own'],
    });
    dao.createRefreshToken.mockResolvedValueOnce(undefined);

    const result = await service.register({
      name: 'Ana Pérez',
      email: 'ana@petshop.local',
      password: 'Password123!',
      passwordConfirmation: 'Password123!',
    });

    const createdHash = dao.createUserWithRole.mock.calls[0][0].passwordHash;
    expect(createdHash).toMatch(/^\$argon2id\$/);
    expect(dao.findRoleBySlug).toHaveBeenCalledWith('customer');
    expect(result.body.user.roles).toEqual(['customer']);
    expect(result.refreshToken).toBeTruthy();

    const payload = tokenService.verifyAccessToken(result.body.accessToken);
    expect(payload.sub).toBe(10);
    expect(payload.permVersion).toBe(1);
    expect(payload).not.toHaveProperty('roles');
  });

  it('C1: devuelve 422 con mensaje genérico ante credenciales inválidas y loguea sin contraseña ni correo completo', async () => {
    const warnSpy = jest
      .spyOn(
        (service as unknown as { logger: { warn: (m: string) => void } })
          .logger,
        'warn',
      )
      .mockImplementation(() => undefined);

    dao.findUserByEmail.mockResolvedValueOnce(null);

    try {
      await service.login({
        email: 'ana.secret@petshop.local',
        password: 'SuperSecretPassword!',
      });
      fail('Debe lanzar UnprocessableEntityException');
    } catch (err) {
      expect(err).toBeInstanceOf(UnprocessableEntityException);
      const response = (err as UnprocessableEntityException).getResponse() as {
        statusCode: number;
        message: string;
        errors: Record<string, string[]>;
      };
      expect(response.statusCode).toBe(422);
      expect(response.message).toBe(
        'Las credenciales no coinciden con nuestros registros.',
      );
      expect(response.errors.email).toContain(
        'Las credenciales no coinciden con nuestros registros.',
      );
    }

    expect(warnSpy).toHaveBeenCalledTimes(1);
    const loggedMessage = warnSpy.mock.calls[0][0];
    expect(loggedMessage).not.toContain('SuperSecretPassword!');
    expect(loggedMessage).not.toContain('ana.secret@petshop.local');
  });

  it('C7: rota refresh_token válido y revoca toda la familia si se reutiliza un token revocado', async () => {
    const rawToken = 'valid-refresh-token-raw';
    const tokenHash = hashRefreshToken(rawToken);

    dao.findRefreshTokenByHash.mockResolvedValueOnce({
      id: 5,
      userId: 10,
      tokenHash,
      familyId: 'fam-1',
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
    });
    dao.getUserAuthContext.mockResolvedValueOnce({
      id: 10,
      name: 'Ana',
      email: 'ana@petshop.local',
      active: true,
      permissionVersion: 1,
      roles: ['customer'],
      permissions: ['cart:manage:own'],
    });
    dao.rotateRefreshToken.mockResolvedValueOnce(true);

    const rotated = await service.refresh(rawToken);
    expect(rotated.body.accessToken).toBeTruthy();
    expect(rotated.refreshToken).not.toBe(rawToken);
    expect(dao.rotateRefreshToken).toHaveBeenCalledWith(
      expect.objectContaining({
        oldTokenId: 5,
        userId: 10,
        familyId: 'fam-1',
      }),
    );

    // Carrera TOCTOU: rotateRefreshToken devuelve false -> revoca toda la familia y 401
    dao.findRefreshTokenByHash.mockResolvedValueOnce({
      id: 6,
      userId: 10,
      tokenHash,
      familyId: 'fam-race',
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
    });
    dao.getUserAuthContext.mockResolvedValueOnce({
      id: 10,
      name: 'Ana',
      email: 'ana@petshop.local',
      active: true,
      permissionVersion: 1,
      roles: ['customer'],
      permissions: ['cart:manage:own'],
    });
    dao.rotateRefreshToken.mockResolvedValueOnce(false);

    await expect(service.refresh(rawToken)).rejects.toThrow(
      UnauthorizedException,
    );
    expect(dao.revokeRefreshTokenFamily).toHaveBeenCalledWith('fam-race');

    // Reuso de token ya revocado
    dao.findRefreshTokenByHash.mockResolvedValueOnce({
      id: 5,
      userId: 10,
      tokenHash,
      familyId: 'fam-1',
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: new Date(),
    });

    await expect(service.refresh(rawToken)).rejects.toThrow(
      UnauthorizedException,
    );
    expect(dao.revokeRefreshTokenFamily).toHaveBeenCalledWith('fam-1');
  });

  it('C2: convierte error de unicidad 23505 en registro concurrente a 422', async () => {
    dao.findUserByEmail.mockResolvedValueOnce(null);
    dao.ensureBaseRbacSeed.mockResolvedValueOnce(undefined);
    dao.findRoleBySlug.mockResolvedValueOnce({
      id: 1,
      slug: 'customer',
      name: 'Cliente',
      isSystem: true,
      active: true,
    });
    dao.createUserWithRole.mockRejectedValueOnce({ sqlState: '23505' });

    await expect(
      service.register({
        name: 'Ana Concurrente',
        email: 'ana@petshop.local',
        password: 'Password123!',
        passwordConfirmation: 'Password123!',
      }),
    ).rejects.toThrow(UnprocessableEntityException);
  });

  it('C8: logout revoca el refresh_token de la cookie o todos los del usuario si no hay cookie', async () => {
    await service.logout(10, 'raw-cookie-token');
    expect(dao.revokeRefreshTokenByHash).toHaveBeenCalledWith(
      10,
      hashRefreshToken('raw-cookie-token'),
    );

    await service.logout(10, undefined);
    expect(dao.revokeAllUserRefreshTokens).toHaveBeenCalledWith(10);
  });

  it('SRV-008: login fusiona el carrito de invitado solo tras autenticar credenciales válidas', async () => {
    const guestSession = 'cs_abcdef0123456789abcdef0123456789';

    // Credenciales inválidas -> 422 y NO fusiona carrito invitado
    dao.findUserByEmail.mockResolvedValueOnce(null);
    await expect(
      service.login(
        { email: 'ana@petshop.local', password: 'WrongPassword!' },
        '127.0.0.1',
        guestSession,
      ),
    ).rejects.toThrow(UnprocessableEntityException);
    expect(cartService.mergeGuestCartIntoUserCart).toHaveBeenCalledTimes(0);

    // Credenciales válidas -> fusiona carrito invitado en el usuario 10
    const passwordHash = await passwordService.hash('ValidPassword123!');
    dao.findUserByEmail.mockResolvedValueOnce({
      id: 10,
      name: 'Ana Pérez',
      email: 'ana@petshop.local',
      passwordHash,
      active: true,
      permissionVersion: 1,
    });
    dao.getUserAuthContext.mockResolvedValueOnce({
      id: 10,
      name: 'Ana Pérez',
      email: 'ana@petshop.local',
      active: true,
      permissionVersion: 1,
      roles: ['customer'],
      permissions: ['cart:manage:own'],
    });
    dao.createRefreshToken.mockResolvedValueOnce(undefined);

    const session = await service.login(
      { email: 'ana@petshop.local', password: 'ValidPassword123!' },
      '127.0.0.1',
      guestSession,
    );

    expect(session.body.user.id).toBe(10);
    expect(cartService.mergeGuestCartIntoUserCart).toHaveBeenCalledWith(
      guestSession,
      10,
    );
  });
});

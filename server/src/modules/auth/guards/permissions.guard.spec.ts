import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtAuthGuard } from './jwt-auth.guard';
import {
  PermissionsGuard,
  REQUIRED_PERMISSIONS_KEY,
} from './permissions.guard';
import { TokenService } from '../domain/token.service';
import { RbacCacheService } from '../services/rbac-cache.service';
import { AuthDao } from '../dao/auth.dao';

function makeHttpContext(request: Record<string, unknown>): ExecutionContext {
  return {
    getHandler: () => () => undefined,
    getClass: () => class DummyController {},
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
}

describe('JwtAuthGuard & PermissionsGuard', () => {
  const tokenService = new TokenService('test-jwt-secret-32-chars-minimum!!');
  let dao: jest.Mocked<AuthDao>;
  let rbacCache: RbacCacheService;
  let jwtGuard: JwtAuthGuard;
  let permissionsGuard: PermissionsGuard;
  let reflector: Reflector;

  beforeEach(() => {
    dao = {
      getUserAuthContext: jest.fn(),
      revokeAllUserRefreshTokens: jest.fn(),
    } as unknown as jest.Mocked<AuthDao>;
    rbacCache = new RbacCacheService(dao);
    reflector = new Reflector();
    jwtGuard = new JwtAuthGuard(tokenService);
    permissionsGuard = new PermissionsGuard(reflector, rbacCache, dao);
  });

  it('C5: JwtAuthGuard rechaza con 401 si falta Authorization o el token es inválido', () => {
    expect(() =>
      jwtGuard.canActivate(makeHttpContext({ headers: {} })),
    ).toThrow(UnauthorizedException);

    expect(() =>
      jwtGuard.canActivate(
        makeHttpContext({
          headers: { authorization: 'Bearer token.invalido' },
        }),
      ),
    ).toThrow(UnauthorizedException);
  });

  it('C5: JwtAuthGuard adjunta auth={userId, permVersion} con token válido', () => {
    const token = tokenService.signAccessToken({ sub: 42, permVersion: 2 });
    const req: Record<string, unknown> = {
      headers: { authorization: `Bearer ${token}` },
    };

    expect(jwtGuard.canActivate(makeHttpContext(req))).toBe(true);
    expect(req.auth).toEqual({ userId: 42, permVersion: 2 });
  });

  it('C6: PermissionsGuard devuelve 403 cuando falta el permiso requerido y 200 cuando lo posee', async () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue(['products:create']);

    dao.getUserAuthContext.mockResolvedValueOnce({
      id: 42,
      name: 'Ana',
      email: 'ana@petshop.local',
      active: true,
      permissionVersion: 1,
      roles: ['customer'],
      permissions: ['cart:manage:own'],
    });

    await expect(
      permissionsGuard.canActivate(
        makeHttpContext({ auth: { userId: 42, permVersion: 1 } }),
      ),
    ).rejects.toThrow(ForbiddenException);

    // Invalidación en caliente: ahora el usuario tiene permiso
    rbacCache.invalidateUser(42);
    dao.getUserAuthContext.mockResolvedValueOnce({
      id: 42,
      name: 'Ana',
      email: 'ana@petshop.local',
      active: true,
      permissionVersion: 2,
      roles: ['catalog_manager'],
      permissions: ['products:create'],
    });

    // Aunque el JWT aún traiga permVersion=1, la caché por userId devuelve el estado autoritativo vigente
    const allowed = await permissionsGuard.canActivate(
      makeHttpContext({ auth: { userId: 42, permVersion: 1 } }),
    );
    expect(allowed).toBe(true);
  });

  it('C6: PermissionsGuard devuelve 401 y revoca refresh tokens si la cuenta fue desactivada', async () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue(['cart:manage:own']);

    dao.getUserAuthContext.mockResolvedValueOnce({
      id: 42,
      name: 'Ana',
      email: 'ana@petshop.local',
      active: false,
      permissionVersion: 2,
      roles: ['customer'],
      permissions: ['cart:manage:own'],
    });

    await expect(
      permissionsGuard.canActivate(
        makeHttpContext({ auth: { userId: 42, permVersion: 1 } }),
      ),
    ).rejects.toThrow(UnauthorizedException);

    expect(dao.revokeAllUserRefreshTokens).toHaveBeenCalledWith(42);
    expect(REQUIRED_PERMISSIONS_KEY).toBe('required_permissions');
  });
});

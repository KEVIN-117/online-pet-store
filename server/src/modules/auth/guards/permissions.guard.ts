import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthenticatedRequest } from '../../../core/interfaces/authenticated-request.interface';
import { AuthDao } from '../dao/auth.dao';
import { RbacCacheService } from '../services/rbac-cache.service';

export const REQUIRED_PERMISSIONS_KEY = 'required_permissions';
export const REQUIRED_ANY_PERMISSIONS_KEY = 'required_any_permissions';

export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata(REQUIRED_PERMISSIONS_KEY, permissions);

export const RequireAnyPermission = (...permissions: string[]) =>
  SetMetadata(REQUIRED_ANY_PERMISSIONS_KEY, permissions);

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly rbacCache: RbacCacheService,
    private readonly authDao: AuthDao,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredAll = this.reflector.getAllAndOverride<string[]>(
      REQUIRED_PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    const requiredAny = this.reflector.getAllAndOverride<string[]>(
      REQUIRED_ANY_PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    const hasAllConstraint = Boolean(requiredAll && requiredAll.length > 0);
    const hasAnyConstraint = Boolean(requiredAny && requiredAny.length > 0);

    if (!hasAllConstraint && !hasAnyConstraint) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const auth = request.auth;
    if (!auth) {
      throw new UnauthorizedException('Sesión requerida.');
    }

    const userContext = await this.rbacCache.getUserAuthContext(auth.userId);
    if (!userContext) {
      throw new UnauthorizedException('Sesión inválida.');
    }

    if (!userContext.active) {
      await this.authDao.revokeAllUserRefreshTokens(auth.userId);
      this.rbacCache.invalidateUser(auth.userId);
      throw new UnauthorizedException('La cuenta se encuentra desactivada.');
    }

    const userPermissions = new Set(userContext.permissions);
    const satisfiesAll =
      !hasAllConstraint ||
      requiredAll!.every((perm) => userPermissions.has(perm));
    const satisfiesAny =
      !hasAnyConstraint ||
      requiredAny!.some((perm) => userPermissions.has(perm));

    if (!satisfiesAll || !satisfiesAny) {
      throw new ForbiddenException(
        'No tienes permisos para realizar esta acción.',
      );
    }

    auth.permissions = userContext.permissions;

    return true;
  }
}

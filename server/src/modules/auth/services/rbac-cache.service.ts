import { Injectable } from '@nestjs/common';
import { envs } from '../../../core/config/envs';
import { AuthDao } from '../dao/auth.dao';
import type {
  RbacCacheEntry,
  UserAuthContext,
} from '../interfaces/auth-records.interface';

/**
 * Caché autoritativa de permisos indexada estrictamente por `userId` (`rbac:user:<userId>`).
 * Nunca utiliza `jwt.permVersion` como clave de caché. En despliegue multi-réplica
 * se sustituye el Map interno por Redis manteniendo exactamente esta interfaz.
 */
@Injectable()
export class RbacCacheService {
  private readonly store = new Map<string, RbacCacheEntry>();

  constructor(private readonly authDao: AuthDao) {}

  private keyFor(userId: number): string {
    return `rbac:user:${userId}`;
  }

  async getUserAuthContext(userId: number): Promise<UserAuthContext | null> {
    const key = this.keyFor(userId);
    const cached = this.store.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.context;
    }

    const fresh = await this.authDao.getUserAuthContext(userId);
    if (!fresh) {
      this.store.delete(key);
      return null;
    }

    this.store.set(key, {
      context: fresh,
      expiresAt: Date.now() + envs.RBAC_CACHE_TTL_MS,
    });
    return fresh;
  }

  invalidateUser(userId: number): void {
    this.store.delete(this.keyFor(userId));
  }

  invalidateUsers(userIds: number[]): void {
    for (const userId of userIds) {
      this.store.delete(this.keyFor(userId));
    }
  }

  clear(): void {
    this.store.clear();
  }
}

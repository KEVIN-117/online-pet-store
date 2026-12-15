import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../core/prisma/prisma.service';
import {
  BASE_PERMISSIONS,
  BASE_ROLES,
  BASE_ROLE_PERMISSIONS,
} from '../domain/rbac-seed';

export interface AuthUserRecord {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  active: boolean;
  permissionVersion: number;
}

export interface RoleRecord {
  id: number;
  slug: string;
  name: string;
  isSystem: boolean;
  active: boolean;
}

export interface UserAuthContext {
  id: number;
  name: string;
  email: string;
  active: boolean;
  permissionVersion: number;
  roles: string[];
  permissions: string[];
}

export interface RefreshTokenRecord {
  id: number;
  userId: number;
  tokenHash: string;
  familyId: string;
  expiresAt: Date;
  revokedAt: Date | null;
}

function toDate(value: unknown): Date {
  if (value instanceof Date) {
    return value;
  }
  return new Date(String(value));
}

function toNullableDate(value: unknown): Date | null {
  if (value === null || value === undefined) {
    return null;
  }
  return toDate(value);
}

@Injectable()
export class AuthDao {
  private rbacSeeded = false;

  constructor(private readonly prisma: PrismaService) {}

  async ensureBaseRbacSeed(): Promise<void> {
    if (this.rbacSeeded) {
      return;
    }

    const existingRoles = await this.prisma.orm.public.Role.all();
    const roleBySlug = new Map(existingRoles.map((r) => [r.slug, r.id]));

    for (const roleDef of BASE_ROLES) {
      if (!roleBySlug.has(roleDef.slug)) {
        const created = await this.prisma.orm.public.Role.create({
          slug: roleDef.slug,
          name: roleDef.name,
          description: roleDef.description,
          isSystem: roleDef.isSystem,
          active: true,
        });
        roleBySlug.set(created.slug, created.id);
      }
    }

    const existingPermissions = await this.prisma.orm.public.Permission.all();
    const permByKey = new Map(existingPermissions.map((p) => [p.key, p.id]));

    for (const permDef of BASE_PERMISSIONS) {
      if (!permByKey.has(permDef.key)) {
        const created = await this.prisma.orm.public.Permission.create({
          key: permDef.key,
          module: permDef.module,
          action: permDef.action,
          scope: permDef.scope,
          description: permDef.description,
        });
        permByKey.set(created.key, created.id);
      }
    }

    const existingLinks = await this.prisma.orm.public.RolePermission.all();
    const linkSet = new Set(
      existingLinks.map((rp) => `${rp.roleId}:${rp.permissionId}`),
    );

    for (const [roleSlug, permKeys] of Object.entries(BASE_ROLE_PERMISSIONS)) {
      const roleId = roleBySlug.get(roleSlug);
      if (!roleId) continue;
      for (const permKey of permKeys) {
        const permissionId = permByKey.get(permKey);
        if (!permissionId) continue;
        const linkKey = `${roleId}:${permissionId}`;
        if (!linkSet.has(linkKey)) {
          await this.prisma.orm.public.RolePermission.create({
            roleId,
            permissionId,
          });
          linkSet.add(linkKey);
        }
      }
    }

    this.rbacSeeded = true;
  }

  async findRoleBySlug(slug: string): Promise<RoleRecord | null> {
    const role = await this.prisma.orm.public.Role.where({ slug }).first();
    if (!role) return null;
    return {
      id: role.id,
      slug: role.slug,
      name: role.name,
      isSystem: role.isSystem,
      active: role.active,
    };
  }

  async findUserByEmail(email: string): Promise<AuthUserRecord | null> {
    const user = await this.prisma.orm.public.User.where({ email }).first();
    if (!user) return null;
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      passwordHash: user.passwordHash,
      active: user.active,
      permissionVersion: user.permissionVersion,
    };
  }

  async findUserById(id: number): Promise<AuthUserRecord | null> {
    const user = await this.prisma.orm.public.User.where({ id }).first();
    if (!user) return null;
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      passwordHash: user.passwordHash,
      active: user.active,
      permissionVersion: user.permissionVersion,
    };
  }

  async createUserWithRole(input: {
    name: string;
    email: string;
    passwordHash: string;
    roleId: number;
  }): Promise<AuthUserRecord> {
    const user = await this.prisma.orm.public.User.create({
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
      active: true,
      permissionVersion: 1,
    });

    await this.prisma.orm.public.UserRole.create({
      userId: user.id,
      roleId: input.roleId,
    });

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      passwordHash: user.passwordHash,
      active: user.active,
      permissionVersion: user.permissionVersion,
    };
  }

  async getUserAuthContext(userId: number): Promise<UserAuthContext | null> {
    const [user, userRoles, allRoles, allRolePermissions, allPermissions] =
      await Promise.all([
        this.prisma.orm.public.User.where({ id: userId }).first(),
        this.prisma.orm.public.UserRole.where({ userId }).all(),
        this.prisma.orm.public.Role.where({ active: true }).all(),
        this.prisma.orm.public.RolePermission.all(),
        this.prisma.orm.public.Permission.all(),
      ]);

    if (!user) {
      return null;
    }

    const activeRoleById = new Map(allRoles.map((r) => [r.id, r]));
    const activeUserRoleIds = new Set<number>();
    const roles: string[] = [];

    for (const ur of userRoles) {
      const role = activeRoleById.get(ur.roleId);
      if (role) {
        activeUserRoleIds.add(role.id);
        roles.push(role.slug);
      }
    }

    const permissionKeyById = new Map(allPermissions.map((p) => [p.id, p.key]));
    const permissionSet = new Set<string>();

    for (const rp of allRolePermissions) {
      if (!activeUserRoleIds.has(rp.roleId)) {
        continue;
      }
      const key = permissionKeyById.get(rp.permissionId);
      if (key) {
        permissionSet.add(key);
      }
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      active: user.active,
      permissionVersion: user.permissionVersion,
      roles: roles.sort(),
      permissions: Array.from(permissionSet).sort(),
    };
  }

  async createRefreshToken(input: {
    userId: number;
    tokenHash: string;
    familyId: string;
    expiresAt: Date;
  }): Promise<void> {
    await this.prisma.orm.public.RefreshToken.create({
      userId: input.userId,
      tokenHash: input.tokenHash,
      familyId: input.familyId,
      expiresAt: input.expiresAt,
    });
  }

  async findRefreshTokenByHash(
    tokenHash: string,
  ): Promise<RefreshTokenRecord | null> {
    const token = await this.prisma.orm.public.RefreshToken.where({
      tokenHash,
    }).first();
    if (!token) return null;
    return {
      id: token.id,
      userId: token.userId,
      tokenHash: token.tokenHash,
      familyId: token.familyId,
      expiresAt: toDate(token.expiresAt),
      revokedAt: toNullableDate(token.revokedAt),
    };
  }

  async rotateRefreshToken(input: {
    oldTokenId: number;
    userId: number;
    newTokenHash: string;
    familyId: string;
    expiresAt: Date;
  }): Promise<void> {
    const now = new Date();
    await this.prisma.orm.public.RefreshToken.where({
      id: input.oldTokenId,
    }).update({ revokedAt: now });

    await this.prisma.orm.public.RefreshToken.create({
      userId: input.userId,
      tokenHash: input.newTokenHash,
      familyId: input.familyId,
      expiresAt: input.expiresAt,
    });
  }

  async revokeRefreshTokenByHash(
    userId: number,
    tokenHash: string,
  ): Promise<void> {
    const token = await this.prisma.orm.public.RefreshToken.where({
      tokenHash,
    }).first();
    if (token && token.userId === userId && !token.revokedAt) {
      await this.prisma.orm.public.RefreshToken.where({
        id: token.id,
      }).update({ revokedAt: new Date() });
    }
  }

  async revokeRefreshTokenFamily(familyId: string): Promise<void> {
    const tokens = await this.prisma.orm.public.RefreshToken.where({
      familyId,
    }).all();
    const now = new Date();
    for (const token of tokens) {
      if (!token.revokedAt) {
        await this.prisma.orm.public.RefreshToken.where({
          id: token.id,
        }).update({ revokedAt: now });
      }
    }
  }

  async revokeAllUserRefreshTokens(userId: number): Promise<void> {
    const tokens = await this.prisma.orm.public.RefreshToken.where({
      userId,
    }).all();
    const now = new Date();
    for (const token of tokens) {
      if (!token.revokedAt) {
        await this.prisma.orm.public.RefreshToken.where({
          id: token.id,
        }).update({ revokedAt: now });
      }
    }
  }
}

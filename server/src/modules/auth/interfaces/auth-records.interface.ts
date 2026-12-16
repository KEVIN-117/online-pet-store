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

export interface RbacCacheEntry {
  context: UserAuthContext;
  expiresAt: number;
}

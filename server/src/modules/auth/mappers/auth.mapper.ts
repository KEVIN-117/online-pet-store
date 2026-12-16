import { envs } from '../../../core/config/envs';
import { UserAuthContext } from '../dao/auth.dao';

export interface AuthUserResponse {
  id: number;
  name: string;
  email: string;
  roles: string[];
  permissions: string[];
}

export interface AuthTokenResponse {
  accessToken: string;
  expiresIn: number;
  user: AuthUserResponse;
}

export function mapAuthUser(context: UserAuthContext): AuthUserResponse {
  return {
    id: context.id,
    name: context.name,
    email: context.email,
    roles: [...context.roles],
    permissions: [...context.permissions],
  };
}

export function mapAuthResponse(
  accessToken: string,
  context: UserAuthContext,
): AuthTokenResponse {
  return {
    accessToken,
    expiresIn: envs.ACCESS_TOKEN_TTL_SECONDS,
    user: mapAuthUser(context),
  };
}

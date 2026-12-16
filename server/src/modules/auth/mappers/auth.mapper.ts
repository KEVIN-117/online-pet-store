import { envs } from '../../../core/config/envs';
import type { UserAuthContext } from '../interfaces/auth-records.interface';
import type {
  AuthTokenResponse,
  AuthUserResponse,
} from '../interfaces/auth-responses.interface';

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

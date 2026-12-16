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

export interface AuthSessionResult {
  body: AuthTokenResponse;
  refreshToken: string;
}

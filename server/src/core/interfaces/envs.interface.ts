export type AppEnvironment = 'development' | 'test' | 'production';

export interface IEnvs {
  PORT: string;
  NODE_ENV: AppEnvironment;
  DATABASE_URL: string;
  TOKEN_SECRET: string;
  ACCESS_TOKEN_TTL_SECONDS: number;
  REFRESH_TOKEN_TTL_MS: number;
  REFRESH_TOKEN_COOKIE_NAME: string;
  REFRESH_TOKEN_COOKIE_PATH: string;
  DEFAULT_USER_ROLE_SLUG: string;
  RBAC_CACHE_TTL_MS: number;
  AUTH_THROTTLE_TTL_MS: number;
  AUTH_THROTTLE_LIMIT: number;
  ARGON2_MEMORY_COST: number;
  ARGON2_TIME_COST: number;
  ARGON2_PARALLELISM: number;
  CORS_ALLOWED_ORIGINS: string[];
  SHIPPING_FLAT_RATE_CENTS: number;
  SHIPPING_FREE_THRESHOLD_CENTS: number;
  CART_SESSION_COOKIE_NAME: string;
}

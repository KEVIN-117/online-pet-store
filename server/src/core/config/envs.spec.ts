import { normalizeNodeEnv, parseEnvs } from './envs';

describe('envs (multi-environment configuration)', () => {
  it('normaliza alias de NODE_ENV (dev, test, prod)', () => {
    expect(normalizeNodeEnv(undefined)).toBe('development');
    expect(normalizeNodeEnv('dev')).toBe('development');
    expect(normalizeNodeEnv('TEST')).toBe('test');
    expect(normalizeNodeEnv('prod')).toBe('production');
    expect(normalizeNodeEnv('production')).toBe('production');
    expect(() => normalizeNodeEnv('staging')).toThrow(/Invalid NODE_ENV/);
  });

  it('parsea variables de auth y RBAC desde env para desarrollo', () => {
    const config = parseEnvs({
      NODE_ENV: 'dev',
      PORT: '4000',
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/pet_store',
      TOKEN_SECRET: 'dev-secret',
      ACCESS_TOKEN_TTL_SECONDS: '1200',
      REFRESH_TOKEN_TTL_MS: '86400000',
      REFRESH_TOKEN_COOKIE_NAME: 'ps_refresh',
      REFRESH_TOKEN_COOKIE_PATH: '/api/v1/auth',
      DEFAULT_USER_ROLE_SLUG: 'member',
      RBAC_CACHE_TTL_MS: '30000',
      AUTH_THROTTLE_TTL_MS: '30000',
      AUTH_THROTTLE_LIMIT: '10',
      ARGON2_MEMORY_COST: '32768',
      ARGON2_TIME_COST: '3',
      ARGON2_PARALLELISM: '2',
      CORS_ALLOWED_ORIGINS: 'https://petshop.app, https://admin.petshop.app',
      SHIPPING_FLAT_RATE_CENTS: '600',
      SHIPPING_FREE_THRESHOLD_CENTS: '7500',
      CART_SESSION_COOKIE_NAME: 'ps_cart',
    });

    expect(config).toEqual({
      NODE_ENV: 'development',
      PORT: '4000',
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/pet_store',
      TOKEN_SECRET: 'dev-secret',
      ACCESS_TOKEN_TTL_SECONDS: 1200,
      REFRESH_TOKEN_TTL_MS: 86400000,
      REFRESH_TOKEN_COOKIE_NAME: 'ps_refresh',
      REFRESH_TOKEN_COOKIE_PATH: '/api/v1/auth',
      DEFAULT_USER_ROLE_SLUG: 'member',
      RBAC_CACHE_TTL_MS: 30000,
      AUTH_THROTTLE_TTL_MS: 30000,
      AUTH_THROTTLE_LIMIT: 10,
      ARGON2_MEMORY_COST: 32768,
      ARGON2_TIME_COST: 3,
      ARGON2_PARALLELISM: 2,
      CORS_ALLOWED_ORIGINS: [
        'https://petshop.app',
        'https://admin.petshop.app',
      ],
      SHIPPING_FLAT_RATE_CENTS: 600,
      SHIPPING_FREE_THRESHOLD_CENTS: 7500,
      CART_SESSION_COOKIE_NAME: 'ps_cart',
      REDIS_HOST: '127.0.0.1',
      REDIS_PORT: 6379,
      REDIS_PASSWORD: '',
      BULLMQ_ENABLED: true,
      ORDER_MAIL_MAX_ATTEMPTS: 3,
      ORDER_MAIL_BACKOFF_MS: 5000,
      MAIL_TRANSPORT: 'log',
      MAIL_FROM: 'no-reply@petshop.local',
      SMTP_HOST: '',
      SMTP_PORT: 587,
      SMTP_SECURE: false,
      SMTP_USER: '',
      SMTP_PASS: '',
    });
  });

  it('en ambiente test permite defaults seguros sin DATABASE_URL', () => {
    const config = parseEnvs({ NODE_ENV: 'test' });
    expect(config.NODE_ENV).toBe('test');
    expect(config.ACCESS_TOKEN_TTL_SECONDS).toBe(900);
    expect(config.REFRESH_TOKEN_TTL_MS).toBe(604_800_000);
    expect(config.REFRESH_TOKEN_COOKIE_NAME).toBe('refresh_token');
    expect(config.REFRESH_TOKEN_COOKIE_PATH).toBe('/api/v1/auth');
    expect(config.DEFAULT_USER_ROLE_SLUG).toBe('customer');
    expect(config.SHIPPING_FLAT_RATE_CENTS).toBe(499);
    expect(config.SHIPPING_FREE_THRESHOLD_CENTS).toBe(5000);
    expect(config.CART_SESSION_COOKIE_NAME).toBe('cart_session');
    expect(config.BULLMQ_ENABLED).toBe(false);
    expect(config.MAIL_TRANSPORT).toBe('log');
  });

  it('exige SMTP_HOST cuando MAIL_TRANSPORT=smtp', () => {
    expect(() =>
      parseEnvs({
        NODE_ENV: 'test',
        MAIL_TRANSPORT: 'smtp',
      }),
    ).toThrow(/SMTP_HOST is required when MAIL_TRANSPORT=smtp/);
  });

  it('en producción exige DATABASE_URL y TOKEN_SECRET de al menos 32 caracteres', () => {
    expect(() =>
      parseEnvs({
        NODE_ENV: 'prod',
        DATABASE_URL: 'postgresql://u:p@host:5432/db',
        TOKEN_SECRET: 'short-secret',
      }),
    ).toThrow(/TOKEN_SECRET must be at least 32 characters/);

    expect(() =>
      parseEnvs({
        NODE_ENV: 'production',
        DATABASE_URL: '',
        TOKEN_SECRET: 'a-very-secure-production-secret-32-chars!!',
      }),
    ).toThrow(/DATABASE_URL is required in production/);

    expect(() =>
      parseEnvs({
        NODE_ENV: 'prod',
        DATABASE_URL: 'postgresql://u:p@host:5432/db',
        TOKEN_SECRET: 'a-very-secure-production-secret-32-chars!!',
        ARGON2_MEMORY_COST: '4096',
      }),
    ).toThrow(/Argon2id in production requires/);

    const validProd = parseEnvs({
      NODE_ENV: 'prod',
      DATABASE_URL: 'postgresql://u:p@host:5432/db',
      TOKEN_SECRET: 'a-very-secure-production-secret-32-chars!!',
    });
    expect(validProd.NODE_ENV).toBe('production');
    expect(validProd.BULLMQ_ENABLED).toBe(true);
  });
});

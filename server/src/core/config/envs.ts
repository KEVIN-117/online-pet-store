import dotenv from 'dotenv';
import { existsSync } from 'fs';
import { resolve } from 'path';
import { z } from 'zod';
import type { AppEnvironment, IEnvs } from '../interfaces/envs.interface';

const ENV_ALIASES: Record<string, AppEnvironment> = {
  dev: 'development',
  development: 'development',
  test: 'test',
  prod: 'production',
  production: 'production',
};

export function normalizeNodeEnv(raw?: string): AppEnvironment {
  const key = (raw ?? 'development').trim().toLowerCase();
  const normalized = ENV_ALIASES[key];
  if (!normalized) {
    throw new Error(
      `Invalid NODE_ENV "${raw}". Expected one of: development (dev), test, production (prod).`,
    );
  }
  return normalized;
}

export function loadEnvFiles(
  nodeEnv: AppEnvironment,
  cwd = process.cwd(),
): void {
  const candidates = [
    `.env.${nodeEnv}.local`,
    `.env.${nodeEnv}`,
    '.env.local',
    '.env',
  ];

  for (const filename of candidates) {
    const filePath = resolve(cwd, filename);
    if (existsSync(filePath)) {
      dotenv.config({ path: filePath, override: false, quiet: true });
    }
  }
}

const baseEnvsSchema = z.object({
  PORT: z.string().trim().min(1).default('3000'),
  NODE_ENV: z.enum(['development', 'test', 'production']),
  DATABASE_URL: z.string().trim().default(''),
  TOKEN_SECRET: z.string().trim().default(''),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  REFRESH_TOKEN_TTL_MS: z.coerce
    .number()
    .int()
    .positive()
    .default(7 * 24 * 60 * 60 * 1000),
  REFRESH_TOKEN_COOKIE_NAME: z.string().trim().min(1).default('refresh_token'),
  REFRESH_TOKEN_COOKIE_PATH: z
    .string()
    .trim()
    .startsWith('/')
    .default('/api/v1/auth'),
  DEFAULT_USER_ROLE_SLUG: z.string().trim().min(1).default('customer'),
  RBAC_CACHE_TTL_MS: z.coerce.number().int().positive().default(60_000),
  AUTH_THROTTLE_TTL_MS: z.coerce.number().int().positive().default(60_000),
  AUTH_THROTTLE_LIMIT: z.coerce.number().int().positive().default(5),
  ARGON2_MEMORY_COST: z.coerce.number().int().min(1024).default(19_456),
  ARGON2_TIME_COST: z.coerce.number().int().min(1).default(2),
  ARGON2_PARALLELISM: z.coerce.number().int().min(1).default(1),
  CORS_ALLOWED_ORIGINS: z
    .string()
    .default('http://localhost:3000,http://localhost:3001')
    .transform((raw) =>
      raw
        .split(',')
        .map((item) => item.trim())
        .filter((item) => item.length > 0),
    ),
  SHIPPING_FLAT_RATE_CENTS: z.coerce.number().int().min(0).default(499),
  SHIPPING_FREE_THRESHOLD_CENTS: z.coerce.number().int().min(0).default(5000),
  CART_SESSION_COOKIE_NAME: z.string().trim().min(1).default('cart_session'),
  REDIS_HOST: z.string().trim().min(1).default('127.0.0.1'),
  REDIS_PORT: z.coerce.number().int().min(1).max(65535).default(6379),
  REDIS_PASSWORD: z.string().default(''),
  BULLMQ_ENABLED: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  ORDER_MAIL_MAX_ATTEMPTS: z.coerce.number().int().min(1).max(20).default(3),
  ORDER_MAIL_BACKOFF_MS: z.coerce.number().int().min(100).default(5000),
  MAIL_TRANSPORT: z.enum(['log', 'smtp']).default('log'),
  MAIL_FROM: z.string().trim().min(3).default('no-reply@petshop.local'),
  SMTP_HOST: z.string().trim().default(''),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
  SMTP_SECURE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  SMTP_USER: z.string().default(''),
  SMTP_PASS: z.string().default(''),
});

export function parseEnvs(rawEnv: Record<string, string | undefined>): IEnvs {
  const nodeEnv = normalizeNodeEnv(rawEnv.NODE_ENV);
  const parsed = baseEnvsSchema.safeParse({
    ...rawEnv,
    NODE_ENV: nodeEnv,
  });

  if (!parsed.success) {
    throw new Error(`Config validation error: ${parsed.error.message}`);
  }

  const data = {
    ...parsed.data,
    BULLMQ_ENABLED: parsed.data.BULLMQ_ENABLED ?? nodeEnv !== 'test',
  };

  if (data.MAIL_TRANSPORT === 'smtp' && !data.SMTP_HOST) {
    throw new Error(
      'Config validation error: SMTP_HOST is required when MAIL_TRANSPORT=smtp.',
    );
  }

  if (data.NODE_ENV === 'production') {
    if (!data.DATABASE_URL) {
      throw new Error(
        'Config validation error: DATABASE_URL is required in production.',
      );
    }
    if (data.TOKEN_SECRET.length < 32) {
      throw new Error(
        'Config validation error: TOKEN_SECRET must be at least 32 characters in production.',
      );
    }
    if (data.ARGON2_MEMORY_COST < 19_456 || data.ARGON2_TIME_COST < 2) {
      throw new Error(
        'Config validation error: Argon2id in production requires ARGON2_MEMORY_COST >= 19456 and ARGON2_TIME_COST >= 2.',
      );
    }
  } else if (data.NODE_ENV === 'development' && !data.DATABASE_URL) {
    throw new Error(
      'Config validation error: DATABASE_URL is required in development.',
    );
  }

  return data as IEnvs;
}

const resolvedNodeEnv = normalizeNodeEnv(process.env.NODE_ENV);
loadEnvFiles(resolvedNodeEnv);

export const envs: IEnvs = parseEnvs(process.env);

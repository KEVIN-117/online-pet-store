import dotenv from 'dotenv';
import { existsSync } from 'fs';
import { resolve } from 'path';
import { z } from 'zod';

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
}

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

  const data = parsed.data;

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

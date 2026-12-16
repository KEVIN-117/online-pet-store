import dotenv from 'dotenv';
import { existsSync } from 'fs';
import { resolve } from 'path';
import { createDb } from './db';
import {
  assertSeedEnvironmentAllowed,
  resolveSeedNodeEnv,
  runSeed,
} from './seed-runner';

function loadLocalEnvFiles(nodeEnv: 'development' | 'test'): void {
  const candidates = [
    `.env.${nodeEnv}.local`,
    `.env.${nodeEnv}`,
    '.env.local',
    '.env',
  ];
  for (const filename of candidates) {
    const filePath = resolve(process.cwd(), filename);
    if (existsSync(filePath)) {
      dotenv.config({ path: filePath, override: false, quiet: true });
    }
  }
}

async function main(): Promise<void> {
  const nodeEnv = resolveSeedNodeEnv(process.env.NODE_ENV);
  assertSeedEnvironmentAllowed(nodeEnv);
  loadLocalEnvFiles(nodeEnv as 'development' | 'test');

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new Error('DATABASE_URL es requerida para ejecutar el seeder.');
  }

  const db = createDb(databaseUrl);
  try {
    const summary = await runSeed(db);
    process.stdout.write(
      `Seed completado (${nodeEnv}): ${summary.petTypes} tipos de mascota, ${summary.categories} categorías, ${summary.brands} marcas, ${summary.products} productos (${summary.variants} variantes, ${summary.images} imágenes), ${summary.coupons} cupones, ${summary.roles} roles y ${summary.permissions} permisos.\n`,
    );
  } finally {
    await db.close();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`Error en seed: ${message}\n`);
  process.exit(1);
});

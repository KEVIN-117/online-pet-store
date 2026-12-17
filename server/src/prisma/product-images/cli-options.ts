import { resolve } from 'path';

export const DEFAULT_IMAGES_DIR = '../assets/products';

export function resolveImagesDir(argv: readonly string[]): string {
  return resolve(process.cwd(), argv[2] ?? DEFAULT_IMAGES_DIR);
}

export function exitWithError(label: string, error: unknown): never {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`Error en ${label}: ${message}\n`);
  process.exit(1);
}

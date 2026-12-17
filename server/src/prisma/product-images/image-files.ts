import { mkdir, readdir, stat, writeFile } from 'fs/promises';
import { join, parse } from 'path';
import sharp from 'sharp';
import type {
  ImageCheckResult,
  ImageConversionResult,
  ImageLimits,
  ImageVerificationReport,
} from './interfaces/product-images.interface';

export const IMAGE_LIMITS: ImageLimits = {
  maxDimension: 1024,
  maxBytes: 300 * 1024,
};

const RAW_DIR_NAME = 'raw';
const RAW_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const QUALITY_START = 90;
const QUALITY_STEP = 5;
const QUALITY_MIN = 20;

async function listFiles(dir: string): Promise<string[]> {
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
      .sort();
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'ENOENT'
    ) {
      return [];
    }
    throw error;
  }
}

export async function checkImageFile(
  dir: string,
  fileName: string,
  limits: ImageLimits = IMAGE_LIMITS,
): Promise<ImageCheckResult> {
  const path = join(dir, fileName);
  const problems: string[] = [];
  try {
    const { size } = await stat(path);
    if (size > limits.maxBytes) {
      problems.push(
        `pesa ${Math.ceil(size / 1024)} KB (máximo ${limits.maxBytes / 1024} KB)`,
      );
    }
    const { format, width, height } = await sharp(path).metadata();
    if (format !== 'webp') {
      problems.push(`no es WebP real (formato: ${format ?? 'desconocido'})`);
    }
    if (width === undefined || height === undefined) {
      problems.push('no se pudieron leer las dimensiones');
    } else {
      if (width !== height) {
        problems.push(`no es cuadrada (${width}x${height})`);
      }
      if (width > limits.maxDimension || height > limits.maxDimension) {
        problems.push(`supera ${limits.maxDimension} px (${width}x${height})`);
      }
    }
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    problems.push(`no se pudo leer la imagen: ${reason}`);
  }
  return { fileName, valid: problems.length === 0, problems };
}

export async function verifyImages(
  dir: string,
  expectedFileNames: readonly string[],
  limits: ImageLimits = IMAGE_LIMITS,
): Promise<ImageVerificationReport> {
  const present = await listFiles(dir);
  const presentSet = new Set(present);
  const expectedSet = new Set(expectedFileNames);

  const missing = expectedFileNames.filter((name) => !presentSet.has(name));
  const unexpected = present.filter((name) => !expectedSet.has(name));
  const invalid: ImageCheckResult[] = [];
  for (const name of expectedFileNames) {
    if (!presentSet.has(name)) continue;
    const result = await checkImageFile(dir, name, limits);
    if (!result.valid) invalid.push(result);
  }

  return {
    expected: expectedFileNames.length,
    missing,
    unexpected,
    invalid,
    ok: missing.length === 0 && unexpected.length === 0 && invalid.length === 0,
  };
}

async function encodeWithinLimit(
  source: string,
  limits: ImageLimits,
): Promise<{ buffer: Buffer; quality: number }> {
  for (let quality = QUALITY_START; quality >= QUALITY_MIN;) {
    const buffer = await sharp(source)
      .resize({
        width: limits.maxDimension,
        height: limits.maxDimension,
        fit: 'cover',
      })
      .webp({ quality })
      .toBuffer();
    if (buffer.length <= limits.maxBytes) return { buffer, quality };
    quality -= QUALITY_STEP;
  }
  throw new Error(
    `no se logró comprimir ${source} a ${limits.maxBytes / 1024} KB sin bajar de calidad ${QUALITY_MIN}`,
  );
}

/**
 * Convierte `raw/<slug>-<n>.(png|jpg|jpeg|webp)` a `<slug>-<n>.webp`.
 * Idempotente: omite los destinos que ya existen y no son más viejos que su origen.
 */
export async function convertRawImages(
  dir: string,
  limits: ImageLimits = IMAGE_LIMITS,
): Promise<ImageConversionResult[]> {
  const rawDir = join(dir, RAW_DIR_NAME);
  const rawFiles = (await listFiles(rawDir)).filter((name) =>
    RAW_EXTENSIONS.has(parse(name).ext.toLowerCase()),
  );
  const byBaseName = new Map<string, string[]>();
  for (const name of rawFiles) {
    const base = parse(name).name;
    byBaseName.set(base, [...(byBaseName.get(base) ?? []), name]);
  }
  const duplicates = [...byBaseName.values()].filter((n) => n.length > 1);
  if (duplicates.length > 0) {
    throw new Error(
      `orígenes duplicados en raw/ (mismo nombre base): ${duplicates
        .map((names) => names.join(', '))
        .join('; ')}`,
    );
  }
  const results: ImageConversionResult[] = [];
  await mkdir(dir, { recursive: true });

  for (const rawName of rawFiles) {
    const fileName = `${parse(rawName).name}.webp`;
    const source = join(rawDir, rawName);
    const target = join(dir, fileName);

    const targetStat = await stat(target).catch(() => null);
    if (targetStat) {
      const sourceStat = await stat(source);
      if (targetStat.mtimeMs >= sourceStat.mtimeMs) continue;
    }

    const { buffer, quality } = await encodeWithinLimit(source, limits);
    await writeFile(target, buffer);
    results.push({ fileName, source: rawName, quality, bytes: buffer.length });
  }
  return results;
}

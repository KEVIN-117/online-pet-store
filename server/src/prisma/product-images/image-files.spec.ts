import { existsSync } from 'fs';
import {
  mkdir,
  mkdtemp,
  readdir,
  rm,
  stat,
  utimes,
  writeFile,
} from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import sharp from 'sharp';
import { convertRawImages, verifyImages } from './image-files';

async function solid(
  width: number,
  height: number,
  format: 'webp' | 'png',
  noise = false,
): Promise<Buffer> {
  const raw = Buffer.alloc(width * height * 3);
  for (let i = 0; i < raw.length; i++) {
    raw[i] = noise ? Math.floor(Math.random() * 256) : 120;
  }
  const image = sharp(raw, { raw: { width, height, channels: 3 } });
  if (format === 'png' && noise) {
    const small = await sharp(Buffer.from(raw.subarray(0, 96 * 96 * 3)), {
      raw: { width: 96, height: 96, channels: 3 },
    })
      .resize(width, height, { kernel: 'cubic' })
      .png()
      .toBuffer();
    return small;
  }
  return format === 'webp'
    ? image.webp({ quality: 100, lossless: noise }).toBuffer()
    : image.png().toBuffer();
}

describe('image-files', () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'product-images-'));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it('detecta faltantes, sobrantes, no-WebP, no cuadradas, >1024 px y >300 KB', async () => {
    const expected = [
      'ok-1.webp',
      'missing-1.webp',
      'fake-1.webp',
      'wide-1.webp',
      'big-1.webp',
      'heavy-1.webp',
    ];
    await writeFile(join(dir, 'ok-1.webp'), await solid(64, 64, 'webp'));
    await writeFile(join(dir, 'fake-1.webp'), await solid(64, 64, 'png'));
    await writeFile(join(dir, 'wide-1.webp'), await solid(64, 32, 'webp'));
    await writeFile(join(dir, 'big-1.webp'), await solid(1100, 1100, 'webp'));
    await writeFile(
      join(dir, 'heavy-1.webp'),
      await solid(600, 600, 'webp', true),
    );
    await writeFile(join(dir, 'extra-9.webp'), await solid(64, 64, 'webp'));
    await mkdir(join(dir, 'raw'));

    const report = await verifyImages(dir, expected);

    expect(report.ok).toBe(false);
    expect(report.expected).toBe(6);
    expect(report.missing).toEqual(['missing-1.webp']);
    expect(report.unexpected).toEqual(['extra-9.webp']);
    const problems = Object.fromEntries(
      report.invalid.map((r) => [r.fileName, r.problems.join(' | ')]),
    );
    expect(Object.keys(problems).sort()).toEqual([
      'big-1.webp',
      'fake-1.webp',
      'heavy-1.webp',
      'wide-1.webp',
    ]);
    expect(problems['fake-1.webp']).toMatch(/webp/i);
    expect(problems['wide-1.webp']).toMatch(/cuadrada/);
    expect(problems['big-1.webp']).toMatch(/1024/);
    expect(problems['heavy-1.webp']).toMatch(/KB/);
  });

  it('verifyImages es ok con archivos válidos y carpeta inexistente reporta todo faltante', async () => {
    await writeFile(join(dir, 'a-1.webp'), await solid(64, 64, 'webp'));
    const good = await verifyImages(dir, ['a-1.webp']);
    expect(good.ok).toBe(true);

    const none = await verifyImages(join(dir, 'nope'), ['a-1.webp']);
    expect(none.ok).toBe(false);
    expect(none.missing).toEqual(['a-1.webp']);
  });

  it('convierte PNG de raw/ a WebP ≤1024 px y ≤300 KB, y es idempotente', async () => {
    const rawDir = join(dir, 'raw');
    await mkdir(rawDir);
    await writeFile(
      join(rawDir, 'prod-1.png'),
      await solid(1500, 1200, 'png', true),
    );

    const first = await convertRawImages(dir);
    expect(first.map((r) => r.fileName)).toEqual(['prod-1.webp']);
    const target = join(dir, 'prod-1.webp');
    const meta = await sharp(target).metadata();
    expect(meta.format).toBe('webp');
    expect(meta.width).toBe(1024);
    expect(meta.height).toBe(1024);
    expect((await stat(target)).size).toBeLessThanOrEqual(300 * 1024);
    expect((await verifyImages(dir, ['prod-1.webp'])).ok).toBe(true);

    const second = await convertRawImages(dir);
    expect(second).toEqual([]);
    expect(existsSync(target)).toBe(true);
    expect((await readdir(dir)).sort()).toEqual(['prod-1.webp', 'raw']);
  });

  it('reconvierte si el raw es más nuevo que el WebP', async () => {
    const rawDir = join(dir, 'raw');
    await mkdir(rawDir);
    const rawFile = join(rawDir, 'p-1.png');
    await writeFile(rawFile, await solid(200, 200, 'png'));
    await convertRawImages(dir);
    const future = new Date(Date.now() + 60_000);
    await writeFile(rawFile, await solid(300, 300, 'png'));
    await utimes(rawFile, future, future);
    const again = await convertRawImages(dir);
    expect(again).toHaveLength(1);
  });

  it('baja la calidad hasta entrar en maxBytes', async () => {
    const rawDir = join(dir, 'raw');
    await mkdir(rawDir);
    await writeFile(
      join(rawDir, 'q-1.png'),
      await solid(1024, 1024, 'png', true),
    );
    const limits = { maxDimension: 1024, maxBytes: 150 * 1024 };
    const [result] = await convertRawImages(dir, limits);
    expect(result.quality).toBeLessThan(90);
    expect(result.bytes).toBeLessThanOrEqual(limits.maxBytes);
  });

  it('falla si no se logra comprimir al límite', async () => {
    const rawDir = join(dir, 'raw');
    await mkdir(rawDir);
    await writeFile(
      join(rawDir, 'q-1.png'),
      await solid(512, 512, 'png', true),
    );
    await expect(
      convertRawImages(dir, { maxDimension: 512, maxBytes: 10 }),
    ).rejects.toThrow();
  });

  it('falla listando orígenes con el mismo nombre base', async () => {
    const rawDir = join(dir, 'raw');
    await mkdir(rawDir);
    await writeFile(join(rawDir, 'foo-1.png'), await solid(64, 64, 'png'));
    await writeFile(join(rawDir, 'foo-1.jpg'), await solid(64, 64, 'png'));
    await expect(convertRawImages(dir)).rejects.toThrow(
      /foo-1\.jpg.*foo-1\.png|foo-1\.png.*foo-1\.jpg/,
    );
  });
});

import { exitWithError, resolveImagesDir } from './cli-options';
import { verifyImages } from './image-files';
import { buildProductImageManifest } from './product-image-manifest';

async function main(): Promise<void> {
  const dir = resolveImagesDir(process.argv);
  const expected = buildProductImageManifest().map((e) => e.fileName);
  const report = await verifyImages(dir, expected);

  const lines: string[] = [];
  for (const name of report.missing) lines.push(`FALTA: ${name}`);
  for (const name of report.unexpected) lines.push(`SOBRA: ${name}`);
  for (const item of report.invalid) {
    lines.push(`INVÁLIDA: ${item.fileName}: ${item.problems.join('; ')}`);
  }

  if (!report.ok) {
    lines.push(
      `Verificación fallida en ${dir}: ${report.missing.length} faltantes, ${report.unexpected.length} sobrantes, ${report.invalid.length} inválidas (de ${report.expected} esperadas).`,
    );
    process.stderr.write(`${lines.join('\n')}\n`);
    process.exit(1);
  }
  process.stdout.write(
    `Imágenes verificadas: ${report.expected}/${report.expected} en ${dir}.\n`,
  );
}

main().catch((error: unknown) => exitWithError('images:verify', error));

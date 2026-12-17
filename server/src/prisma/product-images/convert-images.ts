import { exitWithError, resolveImagesDir } from './cli-options';
import { convertRawImages } from './image-files';

async function main(): Promise<void> {
  const dir = resolveImagesDir(process.argv);
  const results = await convertRawImages(dir);
  for (const r of results) {
    process.stdout.write(
      `${r.source} -> ${r.fileName} (calidad ${r.quality}, ${Math.ceil(r.bytes / 1024)} KB)\n`,
    );
  }
  process.stdout.write(
    `Convertidas ${results.length} imágenes en ${dir} (las ya al día se omiten).\n`,
  );
}

main().catch((error: unknown) => exitWithError('images:convert', error));

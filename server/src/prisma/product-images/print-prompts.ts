import { exitWithError } from './cli-options';
import { buildProductImageManifest } from './product-image-manifest';

try {
  const entries = buildProductImageManifest().map(
    ({ slug, fileName, prompt }) => ({ slug, fileName, prompt }),
  );
  process.stdout.write(`${JSON.stringify(entries, null, 2)}\n`);
} catch (error) {
  exitWithError('images:prompts', error);
}

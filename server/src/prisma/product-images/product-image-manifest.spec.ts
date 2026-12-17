import { SEED_BRANDS, SEED_PRODUCTS } from '../seed-data';
import {
  buildProductImageManifest,
  hasCategoryTemplate,
} from './product-image-manifest';

describe('buildProductImageManifest', () => {
  const manifest = buildProductImageManifest();

  it('2 entradas por producto con nombres únicos <slug>-<n>.webp', () => {
    expect(manifest).toHaveLength(SEED_PRODUCTS.length * 2);
    const fileNames = manifest.map((entry) => entry.fileName);
    expect(new Set(fileNames).size).toBe(fileNames.length);

    SEED_PRODUCTS.forEach((product, index) => {
      const [main, detail] = manifest.slice(index * 2, index * 2 + 2);
      expect(main.fileName).toBe(`${product.slug}-1.webp`);
      expect(main.position).toBe(1);
      expect(detail.fileName).toBe(`${product.slug}-2.webp`);
      expect(detail.position).toBe(2);
      expect(main.slug).toBe(product.slug);
    });
  });

  it('ningún prompt contiene marcas del seed y todos excluyen logos, texto y personas', () => {
    for (const entry of manifest) {
      const prompt = entry.prompt.toLowerCase();
      for (const brand of SEED_BRANDS) {
        expect(prompt).not.toContain(brand.name.toLowerCase());
        expect(prompt).not.toContain(brand.slug.toLowerCase());
      }
      expect(prompt).toMatch(/no logos/);
      expect(prompt).toMatch(/no (legible )?text/);
      expect(prompt).toMatch(/no people/);
    }
  });

  it('quita la marca del nombre si el producto la incluye', () => {
    const [base] = SEED_PRODUCTS;
    const brand = SEED_BRANDS[0];
    const entries = buildProductImageManifest([
      { ...base, name: `${base.name} ${brand.name}` },
    ]);
    expect(entries).toHaveLength(2);
    for (const entry of entries) {
      expect(entry.prompt.toLowerCase()).not.toContain(
        brand.name.toLowerCase(),
      );
    }
  });

  it('cada categoría del seed tiene plantilla y la vista 2 difiere de la 1', () => {
    for (const product of SEED_PRODUCTS) {
      expect(hasCategoryTemplate(product.categorySlug)).toBe(true);
    }
    for (let i = 0; i < manifest.length; i += 2) {
      expect(manifest[i].prompt).not.toBe(manifest[i + 1].prompt);
    }
  });
});

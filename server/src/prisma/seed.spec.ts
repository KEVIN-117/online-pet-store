import {
  buildSeedProducts,
  DEFAULT_FAKER_SEED,
  SEED_BRANDS,
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_PET_TYPES,
  SEED_PRODUCTS,
} from './seed-data';
import {
  assertSeedEnvironmentAllowed,
  runSeed,
  validateSeedDataset,
} from './seed-runner';

describe('Prisma development seed (SRV-012)', () => {
  it('C1: contiene al menos 30 productos activos consistentes con tipos de mascota, categorías, marcas, variantes y cupones', () => {
    expect(() => validateSeedDataset()).not.toThrow();

    const activeProducts = SEED_PRODUCTS.filter((p) => p.active);
    expect(activeProducts.length).toBeGreaterThanOrEqual(30);
    expect(SEED_PET_TYPES.length).toBe(5);
    expect(SEED_CATEGORIES.length).toBe(12);
    expect(SEED_BRANDS.length).toBe(8);
    expect(SEED_COUPONS.some((c) => c.code === 'BIENVENIDO10')).toBe(true);

    const categoryBySlug = new Map(SEED_CATEGORIES.map((c) => [c.slug, c]));
    const brandSlugs = new Set(SEED_BRANDS.map((b) => b.slug));
    const petTypeSlugs = new Set(SEED_PET_TYPES.map((p) => p.slug));
    const seenProductSlugs = new Set<string>();
    const seenSkus = new Set<string>();

    for (const product of SEED_PRODUCTS) {
      expect(seenProductSlugs.has(product.slug)).toBe(false);
      seenProductSlugs.add(product.slug);

      expect(petTypeSlugs.has(product.petTypeSlug)).toBe(true);
      expect(brandSlugs.has(product.brandSlug)).toBe(true);
      const category = categoryBySlug.get(product.categorySlug);
      expect(category).toBeDefined();
      expect(category?.petTypeSlug).toBe(product.petTypeSlug);

      expect(product.rating).toBeGreaterThanOrEqual(0);
      expect(product.rating).toBeLessThanOrEqual(5);
      expect(product.variants.length).toBeGreaterThanOrEqual(2);
      expect(product.images.length).toBeGreaterThanOrEqual(1);

      if (product.active) {
        expect(product.variants.some((v) => v.stock > 0)).toBe(true);
      }

      for (const variant of product.variants) {
        expect(seenSkus.has(variant.sku)).toBe(false);
        seenSkus.add(variant.sku);
        expect(Number.isInteger(variant.price)).toBe(true);
        expect(variant.price).toBeGreaterThan(0);
        expect(Number.isInteger(variant.stock)).toBe(true);
        expect(variant.stock).toBeGreaterThanOrEqual(0);
        if (variant.previousPrice !== undefined) {
          expect(Number.isInteger(variant.previousPrice)).toBe(true);
          expect(variant.previousPrice).toBeGreaterThan(variant.price);
        }
      }
    }
  });

  it('C2: bloquea la ejecución en producción (production / prod) y permite development / test', () => {
    expect(() => assertSeedEnvironmentAllowed('production')).toThrow(
      /no puede ejecutarse en producción/i,
    );
    expect(() => assertSeedEnvironmentAllowed('prod')).toThrow(
      /no puede ejecutarse en producción/i,
    );
    expect(() => assertSeedEnvironmentAllowed('PRODUCTION')).toThrow(
      /no puede ejecutarse en producción/i,
    );

    expect(() => assertSeedEnvironmentAllowed('development')).not.toThrow();
    expect(() => assertSeedEnvironmentAllowed('dev')).not.toThrow();
    expect(() => assertSeedEnvironmentAllowed('test')).not.toThrow();
    expect(() => assertSeedEnvironmentAllowed(undefined)).not.toThrow();
  });

  it('C3: runSeed es idempotente y no duplica registros al ejecutarse dos veces', async () => {
    function makeTable() {
      let nextId = 1;
      const rows: Array<Record<string, unknown>> = [];
      const create = jest.fn(async (data: Record<string, unknown>) => {
        const row = { id: nextId++, ...data };
        rows.push(row);
        return row;
      });
      const where = jest.fn((filter: Record<string, unknown>) => {
        const matches = rows.filter((row) =>
          Object.entries(filter).every(([k, v]) => row[k] === v),
        );
        return {
          first: jest.fn(async () => matches[0] ?? null),
          all: jest.fn(async () => matches),
        };
      });
      return { rows, create, where };
    }

    const tables = {
      PetType: makeTable(),
      Category: makeTable(),
      Brand: makeTable(),
      Product: makeTable(),
      ProductVariant: makeTable(),
      ProductImage: makeTable(),
      Coupon: makeTable(),
      Role: makeTable(),
      Permission: makeTable(),
      RolePermission: makeTable(),
    };

    const fakeDb = { orm: { public: tables } } as unknown as Parameters<
      typeof runSeed
    >[0];

    // C2 en runSeed: rechaza producción sin tocar la BD
    await expect(runSeed(fakeDb, 'production')).rejects.toThrow(
      /no puede ejecutarse en producción/i,
    );
    await expect(runSeed(fakeDb, 'prod')).rejects.toThrow(
      /no puede ejecutarse en producción/i,
    );
    expect(tables.PetType.create).toHaveBeenCalledTimes(0);

    const firstSummary = await runSeed(fakeDb, 'development');
    expect(firstSummary.products).toBe(SEED_PRODUCTS.length);
    expect(tables.Product.rows).toHaveLength(SEED_PRODUCTS.length);

    const tableEntries = Object.entries(tables);
    const countsAfterFirst = Object.fromEntries(
      tableEntries.map(([name, table]) => [
        name,
        {
          creates: table.create.mock.calls.length,
          rows: table.rows.length,
        },
      ]),
    );

    await runSeed(fakeDb, 'development');

    for (const [name, table] of tableEntries) {
      expect(table.create.mock.calls.length).toBe(
        countsAfterFirst[name].creates,
      );
      expect(table.rows.length).toBe(countsAfterFirst[name].rows);
    }
  });

  it('genera el catálogo con @faker-js/faker de forma 100 % determinista para la misma semilla', () => {
    const first = buildSeedProducts(DEFAULT_FAKER_SEED);
    const second = buildSeedProducts(DEFAULT_FAKER_SEED);
    expect(first).toEqual(second);
    expect(first.filter((p) => p.active).length).toBe(32);
  });
});

import {
  BASE_PERMISSIONS,
  BASE_ROLE_PERMISSIONS,
  BASE_ROLES,
} from '../modules/auth/domain/rbac-seed';
import type { createDb } from './db';
import type { SeedSummary } from './interfaces/seed.interface';
import {
  SEED_BRANDS,
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_PET_TYPES,
  SEED_PRODUCTS,
} from './seed-data';

type PrismaDbClient = ReturnType<typeof createDb>;

export function resolveSeedNodeEnv(
  rawNodeEnv?: string,
): 'development' | 'test' | 'production' {
  const key = (rawNodeEnv ?? 'development').trim().toLowerCase();
  if (key === 'dev' || key === 'development') return 'development';
  if (key === 'test') return 'test';
  if (key === 'prod' || key === 'production') return 'production';
  throw new Error(
    `Invalid NODE_ENV "${rawNodeEnv}". Expected one of: development (dev), test, production (prod).`,
  );
}

export function assertSeedEnvironmentAllowed(rawNodeEnv?: string): void {
  const normalized = resolveSeedNodeEnv(rawNodeEnv);
  if (normalized === 'production') {
    throw new Error(
      'El seeder de desarrollo no puede ejecutarse en producción (NODE_ENV=production).',
    );
  }
}

export function validateSeedDataset(): void {
  const petTypeSlugs = new Set<string>();
  for (const pt of SEED_PET_TYPES) {
    if (petTypeSlugs.has(pt.slug)) {
      throw new Error(`PetType duplicado: "${pt.slug}".`);
    }
    petTypeSlugs.add(pt.slug);
  }

  const brandSlugs = new Set<string>();
  for (const brand of SEED_BRANDS) {
    if (brandSlugs.has(brand.slug)) {
      throw new Error(`Marca duplicada: "${brand.slug}".`);
    }
    brandSlugs.add(brand.slug);
  }

  const categoryBySlug = new Map<string, (typeof SEED_CATEGORIES)[number]>();
  for (const category of SEED_CATEGORIES) {
    if (categoryBySlug.has(category.slug)) {
      throw new Error(`Categoría duplicada: "${category.slug}".`);
    }
    if (!petTypeSlugs.has(category.petTypeSlug)) {
      throw new Error(
        `Categoría "${category.slug}" referencia petTypeSlug inexistente "${category.petTypeSlug}".`,
      );
    }
    categoryBySlug.set(category.slug, category);
  }

  const seenCouponCodes = new Set<string>();
  for (const coupon of SEED_COUPONS) {
    if (seenCouponCodes.has(coupon.code)) {
      throw new Error(`Cupón duplicado: "${coupon.code}".`);
    }
    seenCouponCodes.add(coupon.code);
    if (!Number.isInteger(coupon.value) || coupon.value <= 0) {
      throw new Error(`Valor inválido en cupón "${coupon.code}".`);
    }
    if (coupon.type === 'percent' && coupon.value > 100) {
      throw new Error(`Porcentaje inválido en cupón "${coupon.code}".`);
    }
    if (!Number.isInteger(coupon.minPurchase) || coupon.minPurchase < 0) {
      throw new Error(`minPurchase inválido en cupón "${coupon.code}".`);
    }
  }

  const seenProductSlugs = new Set<string>();
  const seenSkus = new Set<string>();

  let activeCount = 0;

  for (const product of SEED_PRODUCTS) {
    if (seenProductSlugs.has(product.slug)) {
      throw new Error(`Producto duplicado: "${product.slug}".`);
    }
    seenProductSlugs.add(product.slug);

    if (!petTypeSlugs.has(product.petTypeSlug)) {
      throw new Error(
        `Producto "${product.slug}" referencia petTypeSlug inexistente "${product.petTypeSlug}".`,
      );
    }
    if (!brandSlugs.has(product.brandSlug)) {
      throw new Error(
        `Producto "${product.slug}" referencia brandSlug inexistente "${product.brandSlug}".`,
      );
    }
    const category = categoryBySlug.get(product.categorySlug);
    if (!category || category.petTypeSlug !== product.petTypeSlug) {
      throw new Error(
        `Producto "${product.slug}" tiene categoría "${product.categorySlug}" inconsistente con petType "${product.petTypeSlug}".`,
      );
    }
    if (product.variants.length === 0) {
      throw new Error(
        `Producto "${product.slug}" debe tener al menos una variante.`,
      );
    }

    if (product.active) {
      activeCount += 1;
    }

    for (const variant of product.variants) {
      if (seenSkus.has(variant.sku)) {
        throw new Error(`SKU duplicado: "${variant.sku}".`);
      }
      seenSkus.add(variant.sku);

      if (!Number.isInteger(variant.price) || variant.price <= 0) {
        throw new Error(`Precio inválido en SKU "${variant.sku}".`);
      }
      if (
        variant.previousPrice !== undefined &&
        (!Number.isInteger(variant.previousPrice) ||
          variant.previousPrice <= variant.price)
      ) {
        throw new Error(`previousPrice inválido en SKU "${variant.sku}".`);
      }
      if (!Number.isInteger(variant.stock) || variant.stock < 0) {
        throw new Error(`Stock inválido en SKU "${variant.sku}".`);
      }
    }

    const seenPositions = new Set<number>();
    for (const image of product.images) {
      if (seenPositions.has(image.position)) {
        throw new Error(
          `Posición de imagen duplicada (${image.position}) en producto "${product.slug}".`,
        );
      }
      seenPositions.add(image.position);
    }
  }

  if (activeCount < 30) {
    throw new Error(
      `El seed requiere al menos 30 productos activos; se encontraron ${activeCount}.`,
    );
  }
}

export async function runSeed(
  db: PrismaDbClient,
  rawNodeEnv: string | undefined = process.env.NODE_ENV,
): Promise<SeedSummary> {
  assertSeedEnvironmentAllowed(rawNodeEnv);
  validateSeedDataset();

  const petTypeIdBySlug = new Map<string, number>();
  for (const pt of SEED_PET_TYPES) {
    const existing = await db.orm.public.PetType.where({
      slug: pt.slug,
    }).first();
    if (existing) {
      petTypeIdBySlug.set(pt.slug, existing.id);
    } else {
      const created = await db.orm.public.PetType.create({
        name: pt.name,
        slug: pt.slug,
        active: pt.active,
      });
      petTypeIdBySlug.set(pt.slug, created.id);
    }
  }

  const categoryIdBySlug = new Map<string, number>();
  for (const cat of SEED_CATEGORIES) {
    const existing = await db.orm.public.Category.where({
      slug: cat.slug,
    }).first();
    if (existing) {
      categoryIdBySlug.set(cat.slug, existing.id);
    } else {
      const created = await db.orm.public.Category.create({
        name: cat.name,
        slug: cat.slug,
        petTypeId: petTypeIdBySlug.get(cat.petTypeSlug)!,
      });
      categoryIdBySlug.set(cat.slug, created.id);
    }
  }

  const brandIdBySlug = new Map<string, number>();
  for (const brand of SEED_BRANDS) {
    const existing = await db.orm.public.Brand.where({
      slug: brand.slug,
    }).first();
    if (existing) {
      brandIdBySlug.set(brand.slug, existing.id);
    } else {
      const created = await db.orm.public.Brand.create({
        name: brand.name,
        slug: brand.slug,
      });
      brandIdBySlug.set(brand.slug, created.id);
    }
  }

  let variantCount = 0;
  let imageCount = 0;

  for (const product of SEED_PRODUCTS) {
    let productRow = await db.orm.public.Product.where({
      slug: product.slug,
    }).first();

    if (!productRow) {
      productRow = await db.orm.public.Product.create({
        name: product.name,
        slug: product.slug,
        description: product.description,
        brandId: brandIdBySlug.get(product.brandSlug)!,
        categoryId: categoryIdBySlug.get(product.categorySlug)!,
        petTypeId: petTypeIdBySlug.get(product.petTypeSlug)!,
        rating: product.rating,
        active: product.active,
      });
    }

    for (const variant of product.variants) {
      const existingVariant = await db.orm.public.ProductVariant.where({
        sku: variant.sku,
      }).first();
      if (!existingVariant) {
        await db.orm.public.ProductVariant.create({
          productId: productRow.id,
          presentation: variant.presentation,
          sku: variant.sku,
          price: variant.price,
          previousPrice: variant.previousPrice ?? null,
          stock: variant.stock,
        });
      }
      variantCount += 1;
    }

    const existingImages = await db.orm.public.ProductImage.where({
      productId: productRow.id,
    }).all();
    const existingPositions = new Set(
      existingImages.map((img) => img.position),
    );

    for (const image of product.images) {
      if (!existingPositions.has(image.position)) {
        await db.orm.public.ProductImage.create({
          productId: productRow.id,
          url: image.url,
          alt: image.alt,
          position: image.position,
        });
      }
      imageCount += 1;
    }
  }

  for (const coupon of SEED_COUPONS) {
    const existing = await db.orm.public.Coupon.where({
      code: coupon.code,
    }).first();
    if (!existing) {
      await db.orm.public.Coupon.create({
        code: coupon.code,
        type: coupon.type,
        value: coupon.value,
        minPurchase: coupon.minPurchase,
        maxUses: coupon.maxUses,
        active: coupon.active,
        startsAt: coupon.startsAt,
        expiresAt: coupon.expiresAt,
      });
    }
  }

  // Roles y permisos RBAC base (idempotente)
  const roleIdBySlug = new Map<string, number>();
  for (const role of BASE_ROLES) {
    const existing = await db.orm.public.Role.where({
      slug: role.slug,
    }).first();
    if (existing) {
      roleIdBySlug.set(role.slug, existing.id);
    } else {
      const created = await db.orm.public.Role.create({
        slug: role.slug,
        name: role.name,
        description: role.description,
        isSystem: role.isSystem,
        active: true,
      });
      roleIdBySlug.set(role.slug, created.id);
    }
  }

  const permissionIdByKey = new Map<string, number>();
  for (const perm of BASE_PERMISSIONS) {
    const existing = await db.orm.public.Permission.where({
      key: perm.key,
    }).first();
    if (existing) {
      permissionIdByKey.set(perm.key, existing.id);
    } else {
      const created = await db.orm.public.Permission.create({
        key: perm.key,
        module: perm.module,
        action: perm.action,
        scope: perm.scope,
        description: perm.description,
      });
      permissionIdByKey.set(perm.key, created.id);
    }
  }

  for (const [roleSlug, permKeys] of Object.entries(BASE_ROLE_PERMISSIONS)) {
    const roleId = roleIdBySlug.get(roleSlug);
    if (!roleId) continue;

    for (const permKey of permKeys) {
      const permissionId = permissionIdByKey.get(permKey);
      if (!permissionId) continue;

      const existing = await db.orm.public.RolePermission.where({
        roleId,
        permissionId,
      }).first();
      if (!existing) {
        await db.orm.public.RolePermission.create({ roleId, permissionId });
      }
    }
  }

  return {
    petTypes: SEED_PET_TYPES.length,
    categories: SEED_CATEGORIES.length,
    brands: SEED_BRANDS.length,
    products: SEED_PRODUCTS.length,
    variants: variantCount,
    images: imageCount,
    coupons: SEED_COUPONS.length,
    roles: BASE_ROLES.length,
    permissions: BASE_PERMISSIONS.length,
  };
}

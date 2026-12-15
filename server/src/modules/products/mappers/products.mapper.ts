import { calculateDiscountPercent } from '../domain/catalog.domain';
import type {
  CatalogBrandRecord,
  CatalogCategoryRecord,
  CatalogPetTypeRecord,
  CatalogProductImageRecord,
  CatalogProductRecord,
} from '../dao/products.dao';

export interface ProductSummaryDto {
  id: number;
  name: string;
  slug: string;
  rating: number;
  active: boolean;
  brand: CatalogBrandRecord;
  category: CatalogCategoryRecord;
  petType: CatalogPetTypeRecord;
  price: number;
  previousPrice: number | null;
  discountPercent: number;
  inStock: boolean;
  primaryImage: CatalogProductImageRecord | null;
}

export interface PaginationMetaDto {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedProductsResponseDto {
  data: ProductSummaryDto[];
  meta: PaginationMetaDto;
}

export interface ProductVariantDetailDto {
  id: number;
  presentation: string;
  sku: string;
  price: number;
  previousPrice: number | null;
  discountPercent: number;
  stock: number;
  disponible: boolean;
}

export interface ProductDetailResponseDto {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  rating: number;
  active: boolean;
  brand: CatalogBrandRecord;
  category: CatalogCategoryRecord;
  petType: CatalogPetTypeRecord;
  variants: ProductVariantDetailDto[];
  images: CatalogProductImageRecord[];
  related: ProductSummaryDto[];
}

export function mapProductToSummary(
  record: CatalogProductRecord,
): ProductSummaryDto {
  const sortedVariants = [...record.variants].sort(
    (a, b) => a.price - b.price || a.id - b.id,
  );
  const featuredVariant = sortedVariants[0];

  const price = featuredVariant ? featuredVariant.price : 0;
  const previousPrice = featuredVariant ? featuredVariant.previousPrice : null;
  const discountPercent = featuredVariant
    ? calculateDiscountPercent(
        featuredVariant.price,
        featuredVariant.previousPrice,
      )
    : 0;
  const inStock = record.variants.some((variant) => variant.stock > 0);

  const sortedImages = [...record.images].sort(
    (a, b) => a.position - b.position || a.id - b.id,
  );
  const primaryImage = sortedImages[0] ?? null;

  return {
    id: record.id,
    name: record.name,
    slug: record.slug,
    rating: record.rating,
    active: record.active,
    brand: {
      id: record.brand.id,
      name: record.brand.name,
      slug: record.brand.slug,
    },
    category: {
      id: record.category.id,
      name: record.category.name,
      slug: record.category.slug,
      petTypeId: record.category.petTypeId,
    },
    petType: {
      id: record.petType.id,
      name: record.petType.name,
      slug: record.petType.slug,
      active: record.petType.active,
    },
    price,
    previousPrice,
    discountPercent,
    inStock,
    primaryImage: primaryImage
      ? {
          id: primaryImage.id,
          url: primaryImage.url,
          alt: primaryImage.alt,
          position: primaryImage.position,
        }
      : null,
  };
}

export function mapCatalogPage(
  items: ProductSummaryDto[],
  page: number,
  limit: number,
  total: number,
): PaginatedProductsResponseDto {
  return {
    data: items,
    meta: {
      page,
      limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    },
  };
}

export function mapProductToDetail(
  record: CatalogProductRecord,
  relatedRecords: CatalogProductRecord[],
): ProductDetailResponseDto {
  const sortedVariants = [...record.variants].sort(
    (a, b) => a.price - b.price || a.id - b.id,
  );
  const sortedImages = [...record.images].sort(
    (a, b) => a.position - b.position || a.id - b.id,
  );

  return {
    id: record.id,
    name: record.name,
    slug: record.slug,
    description: record.description,
    rating: record.rating,
    active: record.active,
    brand: {
      id: record.brand.id,
      name: record.brand.name,
      slug: record.brand.slug,
    },
    category: {
      id: record.category.id,
      name: record.category.name,
      slug: record.category.slug,
      petTypeId: record.category.petTypeId,
    },
    petType: {
      id: record.petType.id,
      name: record.petType.name,
      slug: record.petType.slug,
      active: record.petType.active,
    },
    variants: sortedVariants.map((variant) => ({
      id: variant.id,
      presentation: variant.presentation,
      sku: variant.sku,
      price: variant.price,
      previousPrice: variant.previousPrice,
      discountPercent: calculateDiscountPercent(
        variant.price,
        variant.previousPrice,
      ),
      stock: variant.stock,
      disponible: variant.stock > 0,
    })),
    images: sortedImages.map((image) => ({
      id: image.id,
      url: image.url,
      alt: image.alt,
      position: image.position,
    })),
    related: relatedRecords.map(mapProductToSummary),
  };
}

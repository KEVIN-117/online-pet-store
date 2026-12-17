import type {
  CatalogBrandRecord,
  CatalogCategoryRecord,
  CatalogPetTypeRecord,
  CatalogProductImageRecord,
} from './catalog-records.interface';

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

export interface PetTypeListResponseDto {
  data: CatalogPetTypeRecord[];
}

export interface CategoryListResponseDto {
  data: CatalogCategoryRecord[];
}

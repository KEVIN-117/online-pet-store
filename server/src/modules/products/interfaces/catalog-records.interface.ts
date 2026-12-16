export interface CatalogPetTypeRecord {
  id: number;
  name: string;
  slug: string;
  active: boolean;
}

export interface CatalogCategoryRecord {
  id: number;
  name: string;
  slug: string;
  petTypeId: number;
}

export interface CatalogBrandRecord {
  id: number;
  name: string;
  slug: string;
}

export interface CatalogProductVariantRecord {
  id: number;
  presentation: string;
  sku: string;
  price: number;
  previousPrice: number | null;
  stock: number;
}

export interface CatalogProductImageRecord {
  id: number;
  url: string;
  alt: string | null;
  position: number;
}

export interface CatalogProductRecord {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  rating: number;
  active: boolean;
  brand: CatalogBrandRecord;
  category: CatalogCategoryRecord;
  petType: CatalogPetTypeRecord;
  variants: CatalogProductVariantRecord[];
  images: CatalogProductImageRecord[];
}

export interface CreateVariantRecordInput {
  productId: number;
  presentation: string;
  sku: string;
  price: number;
  previousPrice: number | null;
  stock: number;
}

export interface CreateProductVariantInput {
  productId: number;
  presentation: string;
  sku: string;
  price: number;
  previousPrice?: number | null;
  stock?: number;
}

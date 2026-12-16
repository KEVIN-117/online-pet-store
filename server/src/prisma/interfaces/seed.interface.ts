export interface SeedPetType {
  name: string;
  slug: string;
  active: boolean;
}

export interface SeedCategory {
  name: string;
  slug: string;
  petTypeSlug: string;
}

export interface SeedBrand {
  name: string;
  slug: string;
}

export interface SeedVariant {
  presentation: string;
  sku: string;
  price: number;
  previousPrice?: number;
  stock: number;
}

export interface SeedImage {
  url: string;
  alt: string;
  position: number;
}

export interface SeedProduct {
  name: string;
  slug: string;
  description: string;
  brandSlug: string;
  categorySlug: string;
  petTypeSlug: string;
  rating: number;
  active: boolean;
  variants: SeedVariant[];
  images: SeedImage[];
}

export interface SeedCoupon {
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minPurchase: number;
  maxUses: number | null;
  active: boolean;
  startsAt: Date | null;
  expiresAt: Date | null;
}

export interface SeedSummary {
  petTypes: number;
  categories: number;
  brands: number;
  products: number;
  variants: number;
  images: number;
  coupons: number;
  roles: number;
  permissions: number;
}

import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../core/prisma/prisma.service';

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

@Injectable()
export class ProductsDao {
  constructor(private readonly prisma: PrismaService) {}

  async findActiveCatalogProducts(): Promise<CatalogProductRecord[]> {
    const [products, brands, categories, petTypes, variants, images] =
      await Promise.all([
        this.prisma.orm.public.Product.where({ active: true }).all(),
        this.prisma.orm.public.Brand.all(),
        this.prisma.orm.public.Category.all(),
        this.prisma.orm.public.PetType.all(),
        this.prisma.orm.public.ProductVariant.all(),
        this.prisma.orm.public.ProductImage.all(),
      ]);

    const brandById = new Map(brands.map((b) => [b.id, b]));
    const categoryById = new Map(categories.map((c) => [c.id, c]));
    const petTypeById = new Map(petTypes.map((p) => [p.id, p]));

    const variantsByProductId = new Map<
      number,
      CatalogProductVariantRecord[]
    >();
    for (const variant of variants) {
      const list = variantsByProductId.get(variant.productId) ?? [];
      list.push({
        id: variant.id,
        presentation: variant.presentation,
        sku: variant.sku,
        price: variant.price,
        previousPrice: variant.previousPrice,
        stock: variant.stock,
      });
      variantsByProductId.set(variant.productId, list);
    }

    const imagesByProductId = new Map<number, CatalogProductImageRecord[]>();
    for (const image of images) {
      const list = imagesByProductId.get(image.productId) ?? [];
      list.push({
        id: image.id,
        url: image.url,
        alt: image.alt,
        position: image.position,
      });
      imagesByProductId.set(image.productId, list);
    }

    const records: CatalogProductRecord[] = [];
    for (const product of products) {
      const brand = brandById.get(product.brandId);
      const category = categoryById.get(product.categoryId);
      const petType = petTypeById.get(product.petTypeId);
      if (!brand || !category || !petType) {
        continue;
      }

      records.push({
        id: product.id,
        name: product.name,
        slug: product.slug,
        description: product.description,
        rating: product.rating,
        active: product.active,
        brand: { id: brand.id, name: brand.name, slug: brand.slug },
        category: {
          id: category.id,
          name: category.name,
          slug: category.slug,
          petTypeId: category.petTypeId,
        },
        petType: {
          id: petType.id,
          name: petType.name,
          slug: petType.slug,
          active: petType.active,
        },
        variants: variantsByProductId.get(product.id) ?? [],
        images: imagesByProductId.get(product.id) ?? [],
      });
    }

    return records;
  }

  async findActiveProductBySlug(
    slug: string,
  ): Promise<CatalogProductRecord | null> {
    const product = await this.prisma.orm.public.Product.where({
      slug,
      active: true,
    }).first();

    if (!product) {
      return null;
    }

    const [brand, category, petType, variants, images] = await Promise.all([
      this.prisma.orm.public.Brand.where({ id: product.brandId }).first(),
      this.prisma.orm.public.Category.where({ id: product.categoryId }).first(),
      this.prisma.orm.public.PetType.where({ id: product.petTypeId }).first(),
      this.prisma.orm.public.ProductVariant.where({
        productId: product.id,
      }).all(),
      this.prisma.orm.public.ProductImage.where({
        productId: product.id,
      }).all(),
    ]);

    if (!brand || !category || !petType) {
      return null;
    }

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      rating: product.rating,
      active: product.active,
      brand: { id: brand.id, name: brand.name, slug: brand.slug },
      category: {
        id: category.id,
        name: category.name,
        slug: category.slug,
        petTypeId: category.petTypeId,
      },
      petType: {
        id: petType.id,
        name: petType.name,
        slug: petType.slug,
        active: petType.active,
      },
      variants: variants.map((v) => ({
        id: v.id,
        presentation: v.presentation,
        sku: v.sku,
        price: v.price,
        previousPrice: v.previousPrice,
        stock: v.stock,
      })),
      images: images.map((img) => ({
        id: img.id,
        url: img.url,
        alt: img.alt,
        position: img.position,
      })),
    };
  }

  async findActiveRelatedProducts(
    categoryId: number,
    excludeProductId: number,
    limit = 4,
  ): Promise<CatalogProductRecord[]> {
    const allActive = await this.findActiveCatalogProducts();
    return allActive
      .filter(
        (product) =>
          product.category.id === categoryId && product.id !== excludeProductId,
      )
      .sort((a, b) => b.rating - a.rating || a.id - b.id)
      .slice(0, limit);
  }

  async createVariant(input: CreateVariantRecordInput) {
    return this.prisma.orm.public.ProductVariant.create(input);
  }
}

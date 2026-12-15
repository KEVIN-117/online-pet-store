import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  assertValidCentAmount,
  calculateDiscountPercent,
} from './domain/catalog.domain';
import { CatalogProductRecord, ProductsDao } from './dao/products.dao';
import type { ListProductsQueryDto } from './dto/list-products.dto';
import {
  mapCatalogPage,
  mapProductToDetail,
  mapProductToSummary,
  PaginatedProductsResponseDto,
  ProductDetailResponseDto,
  ProductSummaryDto,
} from './mappers/products.mapper';

export interface CreateProductVariantInput {
  productId: number;
  presentation: string;
  sku: string;
  price: number;
  previousPrice?: number | null;
  stock?: number;
}

function isUniqueConstraintError(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false;
  }
  const candidate = error as { code?: unknown; cause?: unknown };
  if (candidate.code === '23505') {
    return true;
  }
  if (candidate.cause && typeof candidate.cause === 'object') {
    return (candidate.cause as { code?: unknown }).code === '23505';
  }
  return false;
}

function matchesCatalogFilters(
  record: CatalogProductRecord,
  summary: ProductSummaryDto,
  query: ListProductsQueryDto,
): boolean {
  if (!record.active) {
    return false;
  }
  if (query.pet_type && record.petType.slug !== query.pet_type) {
    return false;
  }
  if (query.category && record.category.slug !== query.category) {
    return false;
  }
  if (query.in_stock && !summary.inStock) {
    return false;
  }
  if (query.on_sale) {
    const hasSaleVariant = record.variants.some(
      (v) => v.previousPrice !== null && v.previousPrice > v.price,
    );
    if (!hasSaleVariant) {
      return false;
    }
  }
  if (query.precio_min !== undefined || query.precio_max !== undefined) {
    const matchesPriceRange = record.variants.some((v) => {
      const aboveMin =
        query.precio_min === undefined || v.price >= query.precio_min;
      const belowMax =
        query.precio_max === undefined || v.price <= query.precio_max;
      return aboveMin && belowMax;
    });
    if (!matchesPriceRange) {
      return false;
    }
  }
  if (query.q) {
    const term = query.q.toLowerCase();
    const matchesName = record.name.toLowerCase().includes(term);
    const matchesBrand = record.brand.name.toLowerCase().includes(term);
    if (!matchesName && !matchesBrand) {
      return false;
    }
  }
  return true;
}

function sortCatalogSummaries(
  items: ProductSummaryDto[],
  sort: ListProductsQueryDto['sort'],
): ProductSummaryDto[] {
  const sorted = [...items];
  switch (sort) {
    case 'price_asc':
      return sorted.sort((a, b) => a.price - b.price || a.id - b.id);
    case 'price_desc':
      return sorted.sort((a, b) => b.price - a.price || a.id - b.id);
    case 'rating_desc':
      return sorted.sort((a, b) => b.rating - a.rating || a.id - b.id);
    case 'bestsellers':
      return sorted
        .filter((item) => item.inStock)
        .sort((a, b) => b.rating - a.rating || a.id - b.id);
    case 'relevance':
    default:
      return sorted.sort((a, b) => a.id - b.id);
  }
}

@Injectable()
export class ProductsService {
  constructor(private readonly productsDao: ProductsDao) {}

  getVariantDiscountPercent(
    price: number,
    previousPrice?: number | null,
  ): number {
    return calculateDiscountPercent(price, previousPrice);
  }

  async listCatalog(
    query: ListProductsQueryDto,
  ): Promise<PaginatedProductsResponseDto> {
    const records = await this.productsDao.findActiveCatalogProducts();

    const filtered: ProductSummaryDto[] = [];
    for (const record of records) {
      const summary = mapProductToSummary(record);
      if (matchesCatalogFilters(record, summary, query)) {
        filtered.push(summary);
      }
    }

    const ordered = sortCatalogSummaries(filtered, query.sort);
    const total = ordered.length;
    const offset = (query.page - 1) * query.limit;
    const pageItems = ordered.slice(offset, offset + query.limit);

    return mapCatalogPage(pageItems, query.page, query.limit, total);
  }

  async getProductDetailBySlug(
    slug: string,
  ): Promise<ProductDetailResponseDto> {
    const product = await this.productsDao.findActiveProductBySlug(slug);
    if (!product || !product.active) {
      throw new NotFoundException(`Producto "${slug}" no encontrado`);
    }

    const relatedCandidates = await this.productsDao.findActiveRelatedProducts(
      product.category.id,
      product.id,
      4,
    );

    const related = relatedCandidates
      .filter(
        (item) =>
          item.active &&
          item.category.id === product.category.id &&
          item.id !== product.id,
      )
      .slice(0, 4);

    return mapProductToDetail(product, related);
  }

  async createVariant(input: CreateProductVariantInput) {
    try {
      assertValidCentAmount(input.price, 'price');
      if (input.previousPrice !== null && input.previousPrice !== undefined) {
        assertValidCentAmount(input.previousPrice, 'previousPrice');
      }
      const stock = input.stock ?? 0;
      if (!Number.isInteger(stock) || stock < 0) {
        throw new RangeError('stock debe ser un entero no negativo');
      }
    } catch (error) {
      if (error instanceof RangeError) {
        throw new UnprocessableEntityException({
          statusCode: 422,
          message: 'Validation failed',
          errors: { variant: [error.message] },
        });
      }
      throw error;
    }

    try {
      const variant = await this.productsDao.createVariant({
        productId: input.productId,
        presentation: input.presentation,
        sku: input.sku,
        price: input.price,
        previousPrice: input.previousPrice ?? null,
        stock: input.stock ?? 0,
      });

      return {
        ...variant,
        discountPercent: calculateDiscountPercent(
          variant.price,
          variant.previousPrice,
        ),
      };
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictException(
          `Ya existe una variante con el SKU "${input.sku}"`,
        );
      }
      throw error;
    }
  }
}

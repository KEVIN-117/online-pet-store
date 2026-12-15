import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { PrismaService } from '../../app/core/prisma/prisma.service';
import {
  assertValidCentAmount,
  calculateDiscountPercent,
} from './catalog.domain';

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

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  getVariantDiscountPercent(
    price: number,
    previousPrice?: number | null,
  ): number {
    return calculateDiscountPercent(price, previousPrice);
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
        throw new BadRequestException(error.message);
      }
      throw error;
    }

    try {
      const variant = await this.prisma.orm.public.ProductVariant.create({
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

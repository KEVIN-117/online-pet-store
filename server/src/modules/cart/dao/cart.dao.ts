import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { isUniqueViolationError } from '../../auth/dao/auth.dao';
import type { CartOwner } from '../interfaces/cart-owner.interface';
import type {
  AddCartItemOutcome,
  CartItemRecord,
  CartRecord,
  CartVariantRecord,
} from '../interfaces/cart-records.interface';

@Injectable()
export class CartDao {
  constructor(private readonly prisma: PrismaService) {}

  async findCartByOwner(owner: CartOwner): Promise<CartRecord | null> {
    const rawCart =
      owner.type === 'user'
        ? await this.prisma.orm.public.Cart.where({
            userId: owner.userId,
          }).first()
        : await this.prisma.orm.public.Cart.where({
            sessionId: owner.sessionId,
          }).first();

    if (!rawCart) {
      return null;
    }

    return this.hydrateCart(rawCart);
  }

  async getOrCreateCart(owner: CartOwner): Promise<CartRecord> {
    const existing = await this.findCartByOwner(owner);
    if (existing) {
      return existing;
    }

    try {
      const created =
        owner.type === 'user'
          ? await this.prisma.orm.public.Cart.create({
              userId: owner.userId,
              sessionId: null,
            })
          : await this.prisma.orm.public.Cart.create({
              userId: null,
              sessionId: owner.sessionId,
            });

      return {
        id: created.id,
        userId: created.userId,
        sessionId: created.sessionId,
        items: [],
      };
    } catch (error) {
      if (!isUniqueViolationError(error)) {
        throw error;
      }
      const concurrent = await this.findCartByOwner(owner);
      if (concurrent) {
        return concurrent;
      }
      throw error;
    }
  }

  async findVariantById(variantId: number): Promise<CartVariantRecord | null> {
    const variant = await this.prisma.orm.public.ProductVariant.where({
      id: variantId,
    }).first();
    if (!variant) {
      return null;
    }

    const [product, images] = await Promise.all([
      this.prisma.orm.public.Product.where({ id: variant.productId }).first(),
      this.prisma.orm.public.ProductImage.where({
        productId: variant.productId,
      }).all(),
    ]);

    if (!product) {
      return null;
    }

    const sortedImages = [...images].sort(
      (a, b) => a.position - b.position || a.id - b.id,
    );

    return {
      id: variant.id,
      productId: product.id,
      productName: product.name,
      productSlug: product.slug,
      productActive: product.active,
      presentation: variant.presentation,
      sku: variant.sku,
      price: variant.price,
      stock: variant.stock,
      imageUrl: sortedImages[0]?.url ?? null,
    };
  }

  async findCartItemById(itemId: number): Promise<CartItemRecord | null> {
    const item = await this.prisma.orm.public.CartItem.where({
      id: itemId,
    }).first();
    if (!item) {
      return null;
    }

    const variant = await this.findVariantById(item.variantId);
    if (!variant) {
      return null;
    }

    return {
      id: item.id,
      cartId: item.cartId,
      variantId: item.variantId,
      quantity: item.quantity,
      variant,
    };
  }

  /**
   * Valida stock y suma `deltaQuantity` a la línea `(cartId, variantId)` de forma
   * atómica en una transacción, evitando lost updates y TOCTOU ante llamadas concurrentes.
   */
  async addItemQuantity(
    cartId: number,
    variantId: number,
    deltaQuantity: number,
  ): Promise<AddCartItemOutcome> {
    return this.prisma.client.transaction(async (tx) => {
      const variant = await tx.orm.public.ProductVariant.where({
        id: variantId,
      }).first();
      if (!variant) {
        return { status: 'not_found' };
      }

      const product = await tx.orm.public.Product.where({
        id: variant.productId,
      }).first();
      if (!product || !product.active) {
        return { status: 'not_found' };
      }

      const existing = await tx.orm.public.CartItem.where({
        cartId,
        variantId,
      }).first();

      const nextQuantity = (existing?.quantity ?? 0) + deltaQuantity;
      if (nextQuantity > variant.stock) {
        return {
          status: 'stock_exceeded',
          requested: nextQuantity,
          available: variant.stock,
        };
      }

      if (existing) {
        await tx.orm.public.CartItem.where({ id: existing.id }).update({
          quantity: nextQuantity,
        });
        return { status: 'ok' };
      }

      try {
        await tx.orm.public.CartItem.create({
          cartId,
          variantId,
          quantity: nextQuantity,
        });
        return { status: 'ok' };
      } catch (error) {
        if (!isUniqueViolationError(error)) {
          throw error;
        }
        const concurrent = await tx.orm.public.CartItem.where({
          cartId,
          variantId,
        }).first();
        if (!concurrent) {
          throw error;
        }
        const mergedQuantity = concurrent.quantity + deltaQuantity;
        if (mergedQuantity > variant.stock) {
          return {
            status: 'stock_exceeded',
            requested: mergedQuantity,
            available: variant.stock,
          };
        }
        await tx.orm.public.CartItem.where({ id: concurrent.id }).update({
          quantity: mergedQuantity,
        });
        return { status: 'ok' };
      }
    });
  }

  async updateCartItemQuantity(
    itemId: number,
    quantity: number,
  ): Promise<void> {
    await this.prisma.orm.public.CartItem.where({ id: itemId }).update({
      quantity,
    });
  }

  async deleteCartItem(itemId: number): Promise<void> {
    await this.prisma.orm.public.CartItem.where({ id: itemId }).delete();
  }

  private async hydrateCart(rawCart: {
    id: number;
    userId: number | null;
    sessionId: string | null;
  }): Promise<CartRecord> {
    const rawItems = await this.prisma.orm.public.CartItem.where({
      cartId: rawCart.id,
    }).all();

    if (rawItems.length === 0) {
      return {
        id: rawCart.id,
        userId: rawCart.userId,
        sessionId: rawCart.sessionId,
        items: [],
      };
    }

    const sortedRawItems = [...rawItems].sort((a, b) => a.id - b.id);
    const hydratedVariants = await Promise.all(
      sortedRawItems.map((item) => this.findVariantById(item.variantId)),
    );

    const hydratedItems: CartItemRecord[] = [];
    for (let i = 0; i < sortedRawItems.length; i++) {
      const item = sortedRawItems[i];
      const variant = hydratedVariants[i];
      if (!variant) continue;

      hydratedItems.push({
        id: item.id,
        cartId: item.cartId,
        variantId: item.variantId,
        quantity: item.quantity,
        variant,
      });
    }

    return {
      id: rawCart.id,
      userId: rawCart.userId,
      sessionId: rawCart.sessionId,
      items: hydratedItems,
    };
  }
}

import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { isUniqueViolationError } from '../../auth/dao/auth.dao';
import { planCartMerge } from '../domain/cart.domain';
import type { CartOwner } from '../interfaces/cart-owner.interface';
import type {
  AddCartItemOutcome,
  CartItemRecord,
  CartMergeGuestItem,
  CartRecord,
  CartVariantRecord,
  CouponRecord,
  StoredCouponType,
} from '../interfaces/cart-records.interface';

function toNullableDate(value: unknown): Date | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date ? value : new Date(String(value));
}

function normalizeCouponType(raw: string): StoredCouponType {
  if (raw === 'percent' || raw === 'fixed') {
    return raw;
  }
  return 'invalid';
}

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
        coupon: null,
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
   * atómica en una transacción. Si ocurre un `23505` por inserción concurrente,
   * la transacción hace rollback limpio y se reintenta una vez en una nueva transacción.
   */
  async addItemQuantity(
    cartId: number,
    variantId: number,
    deltaQuantity: number,
  ): Promise<AddCartItemOutcome> {
    const maxAttempts = 2;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await this.prisma.client.transaction(async (tx) => {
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

          await tx.orm.public.CartItem.create({
            cartId,
            variantId,
            quantity: nextQuantity,
          });
          return { status: 'ok' };
        });
      } catch (error) {
        if (isUniqueViolationError(error) && attempt < maxAttempts) {
          continue;
        }
        throw error;
      }
    }

    throw new Error('Failed to add cart item after retry');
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

  async findCouponByCode(code: string): Promise<CouponRecord | null> {
    const coupon = await this.prisma.orm.public.Coupon.where({ code }).first();
    if (!coupon) {
      return null;
    }
    return this.mapCouponRow(coupon);
  }

  async findCouponById(id: number): Promise<CouponRecord | null> {
    const coupon = await this.prisma.orm.public.Coupon.where({ id }).first();
    if (!coupon) {
      return null;
    }
    return this.mapCouponRow(coupon);
  }

  async setCartCoupon(cartId: number, couponId: number | null): Promise<void> {
    await this.prisma.orm.public.Cart.where({ id: cartId }).update({
      couponId,
    });
  }

  /**
   * Fusiona el carrito de invitado (`guestSessionId`) en el carrito del usuario (`userId`)
   * dentro de una sola transacción: suma cantidades acotando al stock, conserva el cupón
   * del invitado si el usuario no tenía uno y elimina el carrito de invitado.
   */
  async mergeGuestCartToUser(
    guestSessionId: string,
    userId: number,
  ): Promise<boolean> {
    const maxAttempts = 2;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await this.prisma.client.transaction(async (tx) => {
          const guestCart = await tx.orm.public.Cart.where({
            sessionId: guestSessionId,
          }).first();

          if (!guestCart) {
            return false;
          }

          const rawGuestItems = await tx.orm.public.CartItem.where({
            cartId: guestCart.id,
          }).all();

          if (rawGuestItems.length === 0 && guestCart.couponId === null) {
            await tx.orm.public.Cart.where({ id: guestCart.id }).delete();
            return false;
          }

          let userCart = await tx.orm.public.Cart.where({ userId }).first();
          if (!userCart) {
            userCart = await tx.orm.public.Cart.create({
              userId,
              sessionId: null,
            });
          }

          const rawUserItems = await tx.orm.public.CartItem.where({
            cartId: userCart.id,
          }).all();

          const guestItemsWithStock: CartMergeGuestItem[] = [];
          for (const item of rawGuestItems) {
            const variant = await tx.orm.public.ProductVariant.where({
              id: item.variantId,
            }).first();
            if (!variant) {
              continue;
            }
            const product = await tx.orm.public.Product.where({
              id: variant.productId,
            }).first();
            guestItemsWithStock.push({
              variantId: item.variantId,
              quantity: item.quantity,
              stock: variant.stock,
              productActive: Boolean(product?.active),
            });
          }

          const plan = planCartMerge(
            rawUserItems.map((item) => ({
              id: item.id,
              variantId: item.variantId,
              quantity: item.quantity,
            })),
            guestItemsWithStock,
          );

          for (const op of plan.toUpdate) {
            await tx.orm.public.CartItem.where({ id: op.itemId }).update({
              quantity: op.quantity,
            });
          }

          for (const op of plan.toInsert) {
            await tx.orm.public.CartItem.create({
              cartId: userCart.id,
              variantId: op.variantId,
              quantity: op.quantity,
            });
          }

          if (userCart.couponId === null && guestCart.couponId !== null) {
            await tx.orm.public.Cart.where({ id: userCart.id }).update({
              couponId: guestCart.couponId,
            });
          }

          await tx.orm.public.Cart.where({ id: guestCart.id }).delete();

          return true;
        });
      } catch (error) {
        if (isUniqueViolationError(error) && attempt < maxAttempts) {
          continue;
        }
        throw error;
      }
    }

    throw new Error('Failed to merge guest cart after retry');
  }

  private mapCouponRow(row: {
    id: number;
    code: string;
    type: string;
    value: number;
    minPurchase: number;
    maxUses: number | null;
    usedCount: number;
    active: boolean;
    startsAt: unknown;
    expiresAt: unknown;
  }): CouponRecord {
    return {
      id: row.id,
      code: row.code,
      type: normalizeCouponType(row.type),
      value: row.value,
      minPurchase: row.minPurchase,
      maxUses: row.maxUses,
      usedCount: row.usedCount,
      active: row.active,
      startsAt: toNullableDate(row.startsAt),
      expiresAt: toNullableDate(row.expiresAt),
    };
  }

  private async hydrateCart(rawCart: {
    id: number;
    userId: number | null;
    sessionId: string | null;
    couponId: number | null;
  }): Promise<CartRecord> {
    const [rawItems, coupon] = await Promise.all([
      this.prisma.orm.public.CartItem.where({ cartId: rawCart.id }).all(),
      rawCart.couponId !== null
        ? this.findCouponById(rawCart.couponId)
        : Promise.resolve(null),
    ]);

    if (rawItems.length === 0) {
      return {
        id: rawCart.id,
        userId: rawCart.userId,
        sessionId: rawCart.sessionId,
        coupon,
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
      coupon,
      items: hydratedItems,
    };
  }
}

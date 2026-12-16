import { randomBytes } from 'crypto';
import type {
  CartMergeGuestItem,
  CartMergeInsertOp,
  CartMergePlan,
  CartMergeUpdateOp,
  CartMergeUserItem,
  CartShippingConfig,
  CartTotalsInputItem,
  CartTotalsResult,
  CouponRecord,
} from '../interfaces/cart-records.interface';

const CART_SESSION_ID_REGEX = /^cs_[a-f0-9]{32}$/;

export function generateCartSessionId(): string {
  return `cs_${randomBytes(16).toString('hex')}`;
}

export function isValidCartSessionId(value: string): boolean {
  return CART_SESSION_ID_REGEX.test(value);
}

export function calculateCartTotals(
  items: readonly CartTotalsInputItem[],
  config: CartShippingConfig,
): CartTotalsResult {
  let itemCount = 0;
  let subtotal = 0;

  for (const item of items) {
    if (!Number.isInteger(item.unitPrice) || item.unitPrice < 0) {
      throw new Error('unitPrice must be a non-negative integer in cents');
    }
    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      throw new Error('quantity must be a positive integer');
    }
    itemCount += item.quantity;
    subtotal += item.unitPrice * item.quantity;
  }

  const discount = Math.min(Math.max(0, config.discountCents), subtotal);
  const discountedSubtotal = subtotal - discount;

  const shipping =
    items.length === 0 ||
    discountedSubtotal === 0 ||
    discountedSubtotal >= config.shippingFreeThresholdCents
      ? 0
      : config.shippingFlatRateCents;

  const total = discountedSubtotal + shipping;

  return {
    itemCount,
    subtotal,
    discount,
    shipping,
    freeShippingThreshold: config.shippingFreeThresholdCents,
    total,
  };
}

export function validateCouponForCart(
  coupon: CouponRecord,
  subtotalCents: number,
  now = new Date(),
): string | null {
  if (!coupon.active) {
    return 'El cupón está inactivo.';
  }

  if (coupon.startsAt && now.getTime() < coupon.startsAt.getTime()) {
    return 'El cupón aún no está vigente.';
  }

  if (coupon.expiresAt && now.getTime() > coupon.expiresAt.getTime()) {
    return 'El cupón está vencido.';
  }

  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
    return 'El cupón alcanzó su límite de usos.';
  }

  if (coupon.type !== 'percent' && coupon.type !== 'fixed') {
    return 'El cupón no es válido.';
  }

  if (subtotalCents <= 0) {
    return 'No se puede aplicar un cupón a un carrito vacío.';
  }

  if (subtotalCents < coupon.minPurchase) {
    return 'El subtotal no alcanza el mínimo de compra requerido para este cupón.';
  }

  if (
    coupon.type === 'percent' &&
    (!Number.isInteger(coupon.value) || coupon.value < 1 || coupon.value > 100)
  ) {
    return 'El cupón no es válido.';
  }

  if (
    coupon.type === 'fixed' &&
    (!Number.isInteger(coupon.value) || coupon.value < 1)
  ) {
    return 'El cupón no es válido.';
  }

  return null;
}

export function calculateCouponDiscount(
  coupon: CouponRecord,
  subtotalCents: number,
): number {
  if (subtotalCents <= 0) {
    return 0;
  }

  if (coupon.type === 'percent') {
    const raw = Math.round((subtotalCents * coupon.value) / 100);
    return Math.min(subtotalCents, Math.max(0, raw));
  }

  if (coupon.type === 'fixed') {
    return Math.min(subtotalCents, Math.max(0, coupon.value));
  }

  return 0;
}

export function planCartMerge(
  userItems: CartMergeUserItem[],
  guestItems: CartMergeGuestItem[],
): CartMergePlan {
  const userByVariant = new Map<number, CartMergeUserItem>(
    userItems.map((item) => [item.variantId, item]),
  );

  const toUpdate: CartMergeUpdateOp[] = [];
  const toInsert: CartMergeInsertOp[] = [];

  for (const guestItem of guestItems) {
    if (
      !guestItem.productActive ||
      guestItem.stock <= 0 ||
      guestItem.quantity <= 0
    ) {
      continue;
    }

    const existing = userByVariant.get(guestItem.variantId);
    if (existing) {
      const mergedQuantity = Math.min(
        existing.quantity + guestItem.quantity,
        guestItem.stock,
      );
      if (mergedQuantity !== existing.quantity) {
        toUpdate.push({
          itemId: existing.id,
          variantId: existing.variantId,
          quantity: mergedQuantity,
        });
      }
      continue;
    }

    const cappedQuantity = Math.min(guestItem.quantity, guestItem.stock);
    if (cappedQuantity > 0) {
      toInsert.push({
        variantId: guestItem.variantId,
        quantity: cappedQuantity,
      });
    }
  }

  return { toUpdate, toInsert };
}

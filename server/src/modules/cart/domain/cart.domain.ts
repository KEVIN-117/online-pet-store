import { randomBytes } from 'crypto';
import type {
  CartShippingConfig,
  CartTotalsInputItem,
  CartTotalsResult,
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

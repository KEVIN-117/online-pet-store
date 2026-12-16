import { envs } from '../../../core/config/envs';
import {
  calculateCartTotals,
  calculateCouponDiscount,
  validateCouponForCart,
} from '../domain/cart.domain';
import type { CartRecord } from '../interfaces/cart-records.interface';
import type {
  AppliedCouponResponse,
  CartItemResponse,
  CartResponse,
} from '../interfaces/cart-responses.interface';

export function mapCartToResponse(
  cart: CartRecord,
  now = new Date(),
): CartResponse {
  const items: CartItemResponse[] = cart.items.map((item) => ({
    id: item.id,
    variantId: item.variantId,
    productId: item.variant.productId,
    productName: item.variant.productName,
    productSlug: item.variant.productSlug,
    presentation: item.variant.presentation,
    sku: item.variant.sku,
    unitPrice: item.variant.price,
    quantity: item.quantity,
    lineTotal: item.variant.price * item.quantity,
    availableStock: item.variant.stock,
    imageUrl: item.variant.imageUrl,
  }));

  const rawSubtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);

  let discountCents = 0;
  let appliedCoupon: AppliedCouponResponse | null = null;

  if (
    cart.coupon &&
    (cart.coupon.type === 'percent' || cart.coupon.type === 'fixed') &&
    validateCouponForCart(cart.coupon, rawSubtotal, now) === null
  ) {
    discountCents = calculateCouponDiscount(cart.coupon, rawSubtotal);
    appliedCoupon = {
      code: cart.coupon.code,
      type: cart.coupon.type,
      value: cart.coupon.value,
      minPurchase: cart.coupon.minPurchase,
      discountAmount: discountCents,
    };
  }

  const totals = calculateCartTotals(
    items.map((item) => ({
      unitPrice: item.unitPrice,
      quantity: item.quantity,
    })),
    {
      discountCents,
      shippingFlatRateCents: envs.SHIPPING_FLAT_RATE_CENTS,
      shippingFreeThresholdCents: envs.SHIPPING_FREE_THRESHOLD_CENTS,
    },
  );

  return {
    id: cart.id,
    sessionId: cart.sessionId,
    items,
    itemCount: totals.itemCount,
    subtotal: totals.subtotal,
    discount: totals.discount,
    shipping: totals.shipping,
    freeShippingThreshold: totals.freeShippingThreshold,
    total: totals.total,
    coupon: appliedCoupon,
  };
}

import { envs } from '../../../core/config/envs';
import { calculateCartTotals } from '../domain/cart.domain';
import type { CartRecord } from '../interfaces/cart-records.interface';
import type {
  CartItemResponse,
  CartResponse,
} from '../interfaces/cart-responses.interface';

export function mapCartToResponse(cart: CartRecord): CartResponse {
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

  const totals = calculateCartTotals(
    items.map((item) => ({
      unitPrice: item.unitPrice,
      quantity: item.quantity,
    })),
    {
      discountCents: 0,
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
    coupon: null,
  };
}

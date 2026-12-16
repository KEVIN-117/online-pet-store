import type { CouponType } from './cart-records.interface';

export interface AppliedCouponResponse {
  code: string;
  type: CouponType;
  value: number;
  minPurchase: number;
  discountAmount: number;
}

export interface CartItemResponse {
  id: number;
  variantId: number;
  productId: number;
  productName: string;
  productSlug: string;
  presentation: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  availableStock: number;
  imageUrl: string | null;
}

export interface CartResponse {
  id: number;
  sessionId: string | null;
  items: CartItemResponse[];
  itemCount: number;
  subtotal: number;
  discount: number;
  shipping: number;
  freeShippingThreshold: number;
  total: number;
  coupon: AppliedCouponResponse | null;
}

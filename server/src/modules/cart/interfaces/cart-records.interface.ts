export interface CartVariantRecord {
  id: number;
  productId: number;
  productName: string;
  productSlug: string;
  productActive: boolean;
  presentation: string;
  sku: string;
  price: number;
  stock: number;
  imageUrl: string | null;
}

export interface CartItemRecord {
  id: number;
  cartId: number;
  variantId: number;
  quantity: number;
  variant: CartVariantRecord;
}

export type CouponType = 'percent' | 'fixed';

export type StoredCouponType = CouponType | 'invalid';

export interface CouponRecord {
  id: number;
  code: string;
  type: StoredCouponType;
  value: number;
  minPurchase: number;
  maxUses: number | null;
  usedCount: number;
  active: boolean;
  startsAt: Date | null;
  expiresAt: Date | null;
}

export interface CartRecord {
  id: number;
  userId: number | null;
  sessionId: string | null;
  coupon: CouponRecord | null;
  items: CartItemRecord[];
}

export interface CartTotalsInputItem {
  unitPrice: number;
  quantity: number;
}

export interface CartShippingConfig {
  discountCents: number;
  shippingFlatRateCents: number;
  shippingFreeThresholdCents: number;
}

export interface CartTotalsResult {
  itemCount: number;
  subtotal: number;
  discount: number;
  shipping: number;
  freeShippingThreshold: number;
  total: number;
}

export type AddCartItemOutcome =
  | { status: 'ok' }
  | { status: 'not_found' }
  | { status: 'stock_exceeded'; requested: number; available: number };

export interface CartMergeUserItem {
  id: number;
  variantId: number;
  quantity: number;
}

export interface CartMergeGuestItem {
  variantId: number;
  quantity: number;
  stock: number;
  productActive: boolean;
}

export interface CartMergeUpdateOp {
  itemId: number;
  variantId: number;
  quantity: number;
}

export interface CartMergeInsertOp {
  variantId: number;
  quantity: number;
}

export interface CartMergePlan {
  toUpdate: CartMergeUpdateOp[];
  toInsert: CartMergeInsertOp[];
}

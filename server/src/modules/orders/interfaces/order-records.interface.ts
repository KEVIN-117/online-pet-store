export type PaymentMethod = 'card' | 'qr' | 'transfer' | 'cash_on_delivery';

export type OrderStatus =
  'pending' | 'confirmed' | 'preparing' | 'shipped' | 'delivered' | 'cancelled';

export interface AddressRecord {
  id: number;
  userId: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  references: string | null;
}

export interface OrderItemRecord {
  id: number;
  orderId: number;
  variantId: number;
  productName: string;
  presentation: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderRecord {
  id: number;
  orderNumber: string;
  userId: number;
  addressId: number;
  couponId: number | null;
  idempotencyKey: string | null;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  createdAt: Date;
  address: AddressRecord;
  items: OrderItemRecord[];
}

export interface StockCheckCandidate {
  variantId: number;
  sku: string;
  productName: string;
  productActive: boolean;
  requested: number;
  available: number;
}

export interface InsufficientStockItem {
  variantId: number;
  sku: string;
  productName: string;
  requested: number;
  available: number;
}

export interface CreateOrderAddressInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  references: string | null;
}

export interface CreateOrderTransactionInput {
  userId: number;
  shippingAddress: CreateOrderAddressInput;
  paymentMethod: PaymentMethod;
  idempotencyKey: string | null;
}

export type CreateOrderOutcome =
  | { status: 'created'; order: OrderRecord }
  | { status: 'idempotent_replay'; order: OrderRecord }
  | { status: 'empty_cart' }
  | { status: 'invalid_coupon'; message: string }
  | { status: 'insufficient_stock'; items: InsufficientStockItem[] };

export type CheckoutRejection = Extract<
  CreateOrderOutcome,
  { status: 'insufficient_stock' | 'invalid_coupon' }
>;

export interface PaginatedOrdersRecord {
  data: OrderRecord[];
  total: number;
}

export interface ResolvedOrderLine {
  variantId: number;
  productName: string;
  presentation: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  availableStock: number;
}

export interface StoredOrderRow {
  id: number;
  orderNumber: string;
  userId: number;
  addressId: number;
  couponId: number | null;
  idempotencyKey: string | null;
  status: string;
  paymentMethod: string;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  createdAt: unknown;
}

export type IdempotencyKeyResult =
  { valid: true; key: string | null } | { valid: false; message: string };

export interface FindOrdersOptions {
  userId?: number;
  page: number;
  limit: number;
}

export type CheckoutTransactionResult =
  CreateOrderOutcome | { status: 'replay'; orderId: number };

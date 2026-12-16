import type { OrderStatus, PaymentMethod } from './order-records.interface';

export interface ShippingAddressResponse {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  references: string | null;
}

export interface OrderItemResponse {
  id: number;
  variantId: number;
  productName: string;
  presentation: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderResponse {
  id: number;
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  shippingAddress: ShippingAddressResponse;
  items: OrderItemResponse[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  createdAt: string;
}

export interface OrdersPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedOrdersResponse {
  data: OrderResponse[];
  meta: OrdersPaginationMeta;
}

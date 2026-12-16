export interface OrderEmailAddress {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  references: string | null;
}

export interface OrderEmailItem {
  productName: string;
  presentation: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderPlacedEventPayload {
  orderId: number;
  orderNumber: string;
  userId: number;
  customerName: string;
  customerEmail: string;
  shippingAddress: OrderEmailAddress;
  items: OrderEmailItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  createdAt: string;
}

export type OrderConfirmationMailJob = OrderPlacedEventPayload;

export interface RenderedOrderEmail {
  subject: string;
  text: string;
  html: string;
}

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface MailSendResult {
  messageId: string;
}

export interface EnqueuedMailJob {
  name: string;
  data: OrderConfirmationMailJob;
  opts?: Record<string, unknown>;
}

export interface MailQueueLike {
  add(
    name: string,
    data: OrderConfirmationMailJob,
    opts?: Record<string, unknown>,
  ): Promise<unknown>;
  getJobs?(): EnqueuedMailJob[];
  clear?(): void;
}

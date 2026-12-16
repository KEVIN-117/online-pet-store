import type { OrderRecord } from '../interfaces/order-records.interface';
import type { OrderResponse } from '../interfaces/order-responses.interface';

export function mapOrderToResponse(order: OrderRecord): OrderResponse {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    paymentMethod: order.paymentMethod,
    shippingAddress: {
      firstName: order.address.firstName,
      lastName: order.address.lastName,
      email: order.address.email,
      phone: order.address.phone,
      city: order.address.city,
      address: order.address.address,
      references: order.address.references,
    },
    items: order.items.map((item) => ({
      id: item.id,
      variantId: item.variantId,
      productName: item.productName,
      presentation: item.presentation,
      sku: item.sku,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      lineTotal: item.lineTotal,
    })),
    subtotal: order.subtotal,
    discount: order.discount,
    shipping: order.shipping,
    total: order.total,
    createdAt: order.createdAt.toISOString(),
  };
}

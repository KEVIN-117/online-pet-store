import { Injectable } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { envs } from '../../../core/config/envs';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { isUniqueViolationError } from '../../auth/dao/auth.dao';
import {
  calculateCartTotals,
  calculateCouponDiscount,
  validateCouponForCart,
} from '../../cart/domain/cart.domain';
import type {
  CouponRecord,
  StoredCouponType,
} from '../../cart/interfaces/cart-records.interface';
import {
  findInsufficientStockItems,
  formatOrderNumber,
} from '../domain/order.domain';
import type {
  AddressRecord,
  CheckoutRejection,
  CheckoutTransactionResult,
  FindOrdersOptions,
  CreateOrderOutcome,
  CreateOrderTransactionInput,
  InsufficientStockItem,
  OrderItemRecord,
  OrderRecord,
  OrderStatus,
  PaginatedOrdersRecord,
  PaymentMethod,
  ResolvedOrderLine,
  StockCheckCandidate,
  StoredOrderRow,
} from '../interfaces/order-records.interface';

const CHECKOUT_LOCK_NAMESPACE = 9001;

class CheckoutRejectedError extends Error {
  constructor(readonly rejection: CheckoutRejection) {
    super(`Checkout rejected: ${rejection.status}`);
  }
}

function toDate(value: unknown): Date {
  return value instanceof Date ? value : new Date(String(value));
}

function toNullableDate(value: unknown): Date | null {
  if (value === null || value === undefined) {
    return null;
  }
  return toDate(value);
}

function normalizeCouponType(raw: string): StoredCouponType {
  if (raw === 'percent' || raw === 'fixed') {
    return raw;
  }
  return 'invalid';
}

const ORDER_STATUSES: readonly OrderStatus[] = [
  'pending',
  'confirmed',
  'preparing',
  'shipped',
  'delivered',
  'cancelled',
];

const PAYMENT_METHODS: readonly PaymentMethod[] = [
  'card',
  'qr',
  'transfer',
  'cash_on_delivery',
];

function isOrderStatus(value: string): value is OrderStatus {
  return ORDER_STATUSES.some((status) => status === value);
}

function isPaymentMethod(value: string): value is PaymentMethod {
  return PAYMENT_METHODS.some((method) => method === value);
}

function parseOrderStatus(value: string): OrderStatus {
  if (!isOrderStatus(value)) {
    throw new Error(`Estado de pedido desconocido: ${value}`);
  }
  return value;
}

function parsePaymentMethod(value: string): PaymentMethod {
  if (!isPaymentMethod(value)) {
    throw new Error(`Método de pago desconocido: ${value}`);
  }
  return value;
}

@Injectable()
export class OrderDao {
  constructor(private readonly prisma: PrismaService) {}

  async createOrderFromCart(
    input: CreateOrderTransactionInput,
  ): Promise<CreateOrderOutcome> {
    if (input.idempotencyKey !== null) {
      const existing = await this.findOrderByIdempotencyKey(
        input.userId,
        input.idempotencyKey,
      );
      if (existing) {
        return { status: 'idempotent_replay', order: existing };
      }
    }

    try {
      const transactionResult = await this.runCheckoutTransaction(input);
      const outcome = await this.resolveTransactionResult(transactionResult);
      if (
        input.idempotencyKey !== null &&
        outcome.status !== 'created' &&
        outcome.status !== 'idempotent_replay'
      ) {
        const existing = await this.findOrderByIdempotencyKey(
          input.userId,
          input.idempotencyKey,
        );
        if (existing) {
          return { status: 'idempotent_replay', order: existing };
        }
      }
      return outcome;
    } catch (error) {
      if (isUniqueViolationError(error) && input.idempotencyKey !== null) {
        const existing = await this.findOrderByIdempotencyKey(
          input.userId,
          input.idempotencyKey,
        );
        if (existing) {
          return { status: 'idempotent_replay', order: existing };
        }
      }
      throw error;
    }
  }

  private async resolveTransactionResult(
    result: CheckoutTransactionResult,
  ): Promise<CreateOrderOutcome> {
    if (result.status !== 'replay') {
      return result;
    }
    const order = await this.findOrderById(result.orderId);
    if (!order) {
      throw new Error(`Pedido ${result.orderId} no encontrado tras el replay`);
    }
    return { status: 'idempotent_replay', order };
  }

  private async runCheckoutTransaction(
    input: CreateOrderTransactionInput,
  ): Promise<CheckoutTransactionResult> {
    try {
      return await this.prisma.client.transaction(
        async (tx): Promise<CheckoutTransactionResult> => {
          // Serializa los checkouts del mismo usuario: evita pedidos duplicados
          // y replays concurrentes que lean antes del commit del primero.
          await tx.execute(
            tx.raw
              .sql`SELECT pg_advisory_xact_lock(${CHECKOUT_LOCK_NAMESPACE}, ${input.userId})`
              .affectedCount()
              .build(),
          );

          if (input.idempotencyKey !== null) {
            const existingRaw = await tx.orm.public.Order.where({
              userId: input.userId,
              idempotencyKey: input.idempotencyKey,
            }).first();
            if (existingRaw) {
              return { status: 'replay', orderId: existingRaw.id };
            }
          }

          const cart = await tx.orm.public.Cart.where({
            userId: input.userId,
          }).first();
          if (!cart) {
            return { status: 'empty_cart' };
          }

          const rawCartItems = await tx.orm.public.CartItem.where({
            cartId: cart.id,
          }).all();
          if (rawCartItems.length === 0) {
            return { status: 'empty_cart' };
          }

          // Orden determinista por variantId para evitar deadlocks en compras concurrentes
          const sortedCartItems = [...rawCartItems].sort(
            (a, b) => a.variantId - b.variantId,
          );

          const stockCandidates: StockCheckCandidate[] = [];
          const resolvedLines: ResolvedOrderLine[] = [];

          for (const item of sortedCartItems) {
            const variant = await tx.orm.public.ProductVariant.where({
              id: item.variantId,
            }).first();
            if (!variant) {
              stockCandidates.push({
                variantId: item.variantId,
                sku: 'UNKNOWN',
                productName: `Variante #${item.variantId}`,
                productActive: false,
                requested: item.quantity,
                available: 0,
              });
              continue;
            }

            const product = await tx.orm.public.Product.where({
              id: variant.productId,
            }).first();
            const productName = product?.name ?? variant.sku;
            const productActive = Boolean(product?.active);

            stockCandidates.push({
              variantId: variant.id,
              sku: variant.sku,
              productName,
              productActive,
              requested: item.quantity,
              available: variant.stock,
            });

            resolvedLines.push({
              variantId: variant.id,
              productName,
              presentation: variant.presentation,
              sku: variant.sku,
              unitPrice: variant.price,
              quantity: item.quantity,
              availableStock: variant.stock,
            });
          }

          const stockFailures = findInsufficientStockItems(stockCandidates);
          if (stockFailures.length > 0) {
            return { status: 'insufficient_stock', items: stockFailures };
          }

          const now = new Date();
          const rawSubtotal = resolvedLines.reduce(
            (sum, line) => sum + line.unitPrice * line.quantity,
            0,
          );

          let discountCents = 0;
          let validCoupon: CouponRecord | null = null;

          if (cart.couponId !== null) {
            const rawCoupon = await tx.orm.public.Coupon.where({
              id: cart.couponId,
            }).first();
            if (!rawCoupon) {
              return {
                status: 'invalid_coupon',
                message: 'El cupón aplicado ya no existe.',
              };
            }
            const couponRecord: CouponRecord = {
              id: rawCoupon.id,
              code: rawCoupon.code,
              type: normalizeCouponType(rawCoupon.type),
              value: rawCoupon.value,
              minPurchase: rawCoupon.minPurchase,
              maxUses: rawCoupon.maxUses,
              usedCount: rawCoupon.usedCount,
              active: rawCoupon.active,
              startsAt: toNullableDate(rawCoupon.startsAt),
              expiresAt: toNullableDate(rawCoupon.expiresAt),
            };
            const couponError = validateCouponForCart(
              couponRecord,
              rawSubtotal,
              now,
            );
            if (couponError) {
              return { status: 'invalid_coupon', message: couponError };
            }
            discountCents = calculateCouponDiscount(couponRecord, rawSubtotal);
            validCoupon = couponRecord;
          }

          const totals = calculateCartTotals(
            resolvedLines.map((line) => ({
              unitPrice: line.unitPrice,
              quantity: line.quantity,
            })),
            {
              discountCents,
              shippingFlatRateCents: envs.SHIPPING_FLAT_RATE_CENTS,
              shippingFreeThresholdCents: envs.SHIPPING_FREE_THRESHOLD_CENTS,
            },
          );

          // Decremento atómico condicional: UPDATE ... WHERE stock >= cantidad
          const lostRaces: InsufficientStockItem[] = [];
          for (const line of resolvedLines) {
            const updatedRows = await tx.orm.public.ProductVariant.where({
              id: line.variantId,
            })
              .where((variant) => variant.stock.gte(line.quantity))
              .updateAll((variant, { fns }) => ({
                stock: fns.raw`${variant.stock} - ${line.quantity}`.returns(
                  'pg/int4@1',
                ),
              }));
            if (updatedRows.length === 0) {
              const current = await tx.orm.public.ProductVariant.where({
                id: line.variantId,
              }).first();
              lostRaces.push({
                variantId: line.variantId,
                sku: line.sku,
                productName: line.productName,
                requested: line.quantity,
                available: current?.stock ?? 0,
              });
            }
          }
          if (lostRaces.length > 0) {
            throw new CheckoutRejectedError({
              status: 'insufficient_stock',
              items: lostRaces,
            });
          }

          if (validCoupon) {
            const couponScope = tx.orm.public.Coupon.where({
              id: validCoupon.id,
            });
            const maxUses = validCoupon.maxUses;
            const eligibleCoupon =
              maxUses === null
                ? couponScope
                : couponScope.where((coupon) => coupon.usedCount.lt(maxUses));
            const updatedCoupons = await eligibleCoupon.updateAll(
              (coupon, { fns }) => ({
                usedCount: fns.raw`${coupon.usedCount} + 1`.returns(
                  'pg/int4@1',
                ),
              }),
            );
            if (updatedCoupons.length === 0) {
              throw new CheckoutRejectedError({
                status: 'invalid_coupon',
                message: 'El cupón alcanzó su límite de usos.',
              });
            }
          }

          const createdAddress = await tx.orm.public.Address.create({
            userId: input.userId,
            firstName: input.shippingAddress.firstName,
            lastName: input.shippingAddress.lastName,
            email: input.shippingAddress.email,
            phone: input.shippingAddress.phone,
            city: input.shippingAddress.city,
            address: input.shippingAddress.address,
            references: input.shippingAddress.references,
          });

          const tempOrderNumber = `TMP-${randomBytes(12).toString('hex')}`;
          const createdOrder = await tx.orm.public.Order.create({
            orderNumber: tempOrderNumber,
            userId: input.userId,
            addressId: createdAddress.id,
            couponId: validCoupon ? validCoupon.id : null,
            idempotencyKey: input.idempotencyKey,
            status: 'confirmed',
            paymentMethod: input.paymentMethod,
            subtotal: totals.subtotal,
            discount: totals.discount,
            shipping: totals.shipping,
            total: totals.total,
          });

          const createdAt = toDate(createdOrder.createdAt);
          const finalOrderNumber = formatOrderNumber(
            createdOrder.id,
            createdAt,
          );

          await tx.orm.public.Order.where({ id: createdOrder.id }).update({
            orderNumber: finalOrderNumber,
          });

          const createdItems: OrderItemRecord[] = [];
          for (const line of resolvedLines) {
            const lineTotal = line.unitPrice * line.quantity;
            const createdItem = await tx.orm.public.OrderItem.create({
              orderId: createdOrder.id,
              variantId: line.variantId,
              productName: line.productName,
              presentation: line.presentation,
              sku: line.sku,
              unitPrice: line.unitPrice,
              quantity: line.quantity,
              lineTotal,
            });
            createdItems.push({
              id: createdItem.id,
              orderId: createdOrder.id,
              variantId: createdItem.variantId,
              productName: createdItem.productName,
              presentation: createdItem.presentation,
              sku: createdItem.sku,
              unitPrice: createdItem.unitPrice,
              quantity: createdItem.quantity,
              lineTotal: createdItem.lineTotal,
            });
          }

          // Vaciar el carrito dentro de la misma transacción
          for (const cartItem of sortedCartItems) {
            await tx.orm.public.CartItem.where({ id: cartItem.id }).delete();
          }
          await tx.orm.public.Cart.where({ id: cart.id }).update({
            couponId: null,
          });

          const addressRecord: AddressRecord = {
            id: createdAddress.id,
            userId: createdAddress.userId,
            firstName: createdAddress.firstName,
            lastName: createdAddress.lastName,
            email: createdAddress.email,
            phone: createdAddress.phone,
            city: createdAddress.city,
            address: createdAddress.address,
            references: createdAddress.references,
          };

          const orderRecord: OrderRecord = {
            id: createdOrder.id,
            orderNumber: finalOrderNumber,
            userId: createdOrder.userId,
            addressId: createdOrder.addressId,
            couponId: createdOrder.couponId,
            idempotencyKey: createdOrder.idempotencyKey,
            status: parseOrderStatus(createdOrder.status),
            paymentMethod: parsePaymentMethod(createdOrder.paymentMethod),
            subtotal: createdOrder.subtotal,
            discount: createdOrder.discount,
            shipping: createdOrder.shipping,
            total: createdOrder.total,
            createdAt,
            address: addressRecord,
            items: createdItems,
          };

          return { status: 'created', order: orderRecord };
        },
      );
    } catch (error) {
      if (error instanceof CheckoutRejectedError) {
        return error.rejection;
      }
      throw error;
    }
  }

  async findOrderById(orderId: number): Promise<OrderRecord | null> {
    const rawOrder = await this.prisma.orm.public.Order.where({
      id: orderId,
    }).first();
    if (!rawOrder) {
      return null;
    }
    return this.hydrateOrder(rawOrder);
  }

  async findOrders(options: FindOrdersOptions): Promise<PaginatedOrdersRecord> {
    const scope =
      options.userId !== undefined
        ? this.prisma.orm.public.Order.where({ userId: options.userId })
        : this.prisma.orm.public.Order.where((order) => order.id.gte(1));

    const [pageRows, totals] = await Promise.all([
      scope
        .orderBy((order) => order.id.desc())
        .limit(options.limit)
        .offset((options.page - 1) * options.limit)
        .all(),
      scope.aggregate((agg) => ({ total: agg.count() })),
    ]);
    const total = totals.total;

    return { data: await this.hydrateOrders(pageRows), total };
  }

  private async findOrderByIdempotencyKey(
    userId: number,
    idempotencyKey: string,
  ): Promise<OrderRecord | null> {
    const rawOrder = await this.prisma.orm.public.Order.where({
      userId,
      idempotencyKey,
    }).first();
    if (!rawOrder) {
      return null;
    }
    return this.hydrateOrder(rawOrder);
  }

  private async hydrateOrder(
    rawOrder: StoredOrderRow,
  ): Promise<OrderRecord | null> {
    const [order] = await this.hydrateOrders([rawOrder]);
    return order ?? null;
  }

  private async hydrateOrders(
    rawOrders: StoredOrderRow[],
  ): Promise<OrderRecord[]> {
    if (rawOrders.length === 0) {
      return [];
    }
    const addressIds = rawOrders.map((order) => order.addressId);
    const orderIds = rawOrders.map((order) => order.id);

    const [rawAddresses, rawItems] = await Promise.all([
      this.prisma.orm.public.Address.where((address) =>
        address.id.in(addressIds),
      ).all(),
      this.prisma.orm.public.OrderItem.where((item) =>
        item.orderId.in(orderIds),
      ).all(),
    ]);

    const orders: OrderRecord[] = [];
    for (const rawOrder of rawOrders) {
      const rawAddress = rawAddresses.find(
        (address) => address.id === rawOrder.addressId,
      );
      if (!rawAddress) {
        continue;
      }
      const items = rawItems
        .filter((item) => item.orderId === rawOrder.id)
        .sort((a, b) => a.id - b.id);

      orders.push({
        id: rawOrder.id,
        orderNumber: rawOrder.orderNumber,
        userId: rawOrder.userId,
        addressId: rawOrder.addressId,
        couponId: rawOrder.couponId,
        idempotencyKey: rawOrder.idempotencyKey,
        status: parseOrderStatus(rawOrder.status),
        paymentMethod: parsePaymentMethod(rawOrder.paymentMethod),
        subtotal: rawOrder.subtotal,
        discount: rawOrder.discount,
        shipping: rawOrder.shipping,
        total: rawOrder.total,
        createdAt: toDate(rawOrder.createdAt),
        address: {
          id: rawAddress.id,
          userId: rawAddress.userId,
          firstName: rawAddress.firstName,
          lastName: rawAddress.lastName,
          email: rawAddress.email,
          phone: rawAddress.phone,
          city: rawAddress.city,
          address: rawAddress.address,
          references: rawAddress.references,
        },
        items: items.map((item) => ({
          id: item.id,
          orderId: item.orderId,
          variantId: item.variantId,
          productName: item.productName,
          presentation: item.presentation,
          sku: item.sku,
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          lineTotal: item.lineTotal,
        })),
      });
    }
    return orders;
  }
}

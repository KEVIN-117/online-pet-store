import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { OrderPlacedEventPayload } from '../mail/interfaces/mail.interface';
import { ORDER_PLACED_EVENT } from '../mail/mail.constants';
import { OrderDao } from './dao/order.dao';
import { normalizeIdempotencyKey } from './domain/order.domain';
import type { CreateOrderDto } from './dto/create-order.dto';
import type { ListOrdersQueryDto } from './dto/list-orders.dto';
import type {
  OrderResponse,
  PaginatedOrdersResponse,
} from './interfaces/order-responses.interface';
import { mapOrderToResponse } from './mappers/order.mapper';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly orderDao: OrderDao,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async createOrder(
    userId: number,
    dto: CreateOrderDto,
    rawIdempotencyKey?: string,
  ): Promise<OrderResponse> {
    const keyResult = normalizeIdempotencyKey(rawIdempotencyKey);
    if (keyResult.valid === false) {
      throw new UnprocessableEntityException({
        statusCode: 422,
        message: 'Validation failed',
        errors: {
          idempotencyKey: [keyResult.message],
        },
      });
    }
    const idempotencyKey = keyResult.key;

    const outcome = await this.orderDao.createOrderFromCart({
      userId,
      shippingAddress: {
        firstName: dto.shippingAddress.firstName,
        lastName: dto.shippingAddress.lastName,
        email: dto.shippingAddress.email,
        phone: dto.shippingAddress.phone,
        city: dto.shippingAddress.city,
        address: dto.shippingAddress.address,
        references: dto.shippingAddress.references ?? null,
      },
      paymentMethod: dto.paymentMethod,
      idempotencyKey,
    });

    if (outcome.status === 'empty_cart') {
      throw new UnprocessableEntityException({
        statusCode: 422,
        message: 'Validation failed',
        errors: {
          cart: ['El carrito está vacío.'],
        },
      });
    }

    if (outcome.status === 'invalid_coupon') {
      throw new UnprocessableEntityException({
        statusCode: 422,
        message: 'Validation failed',
        errors: {
          coupon: [outcome.message],
        },
      });
    }

    if (outcome.status === 'insufficient_stock') {
      throw new ConflictException({
        statusCode: 409,
        error: 'Conflict',
        message: 'Stock insuficiente para completar el pedido.',
        items: outcome.items,
      });
    }

    if (outcome.status === 'created') {
      const itemCount = outcome.order.items.reduce(
        (sum, item) => sum + item.quantity,
        0,
      );
      this.logger.log(
        `Pedido creado orderId=${outcome.order.id} orderNumber=${outcome.order.orderNumber} userId=${userId} total=${outcome.order.total} itemCount=${itemCount}`,
      );

      const eventPayload: OrderPlacedEventPayload = {
        orderId: outcome.order.id,
        orderNumber: outcome.order.orderNumber,
        userId: outcome.order.userId,
        customerName:
          `${outcome.order.address.firstName} ${outcome.order.address.lastName}`.trim(),
        customerEmail: outcome.order.address.email,
        shippingAddress: {
          firstName: outcome.order.address.firstName,
          lastName: outcome.order.address.lastName,
          email: outcome.order.address.email,
          phone: outcome.order.address.phone,
          city: outcome.order.address.city,
          address: outcome.order.address.address,
          references: outcome.order.address.references,
        },
        items: outcome.order.items.map((item) => ({
          productName: item.productName,
          presentation: item.presentation,
          sku: item.sku,
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          lineTotal: item.lineTotal,
        })),
        subtotal: outcome.order.subtotal,
        discount: outcome.order.discount,
        shipping: outcome.order.shipping,
        total: outcome.order.total,
        createdAt: outcome.order.createdAt.toISOString(),
      };

      this.eventEmitter.emit(ORDER_PLACED_EVENT, eventPayload);
    }

    return mapOrderToResponse(outcome.order);
  }

  async listOrders(
    userId: number,
    canReadAny: boolean,
    query: ListOrdersQueryDto,
  ): Promise<PaginatedOrdersResponse> {
    const { data, total } = await this.orderDao.findOrders({
      userId: canReadAny ? undefined : userId,
      page: query.page,
      limit: query.limit,
    });

    const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);

    return {
      data: data.map((order) => mapOrderToResponse(order)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages,
      },
    };
  }

  async getOrderById(
    userId: number,
    canReadAny: boolean,
    orderId: number,
  ): Promise<OrderResponse> {
    const order = await this.orderDao.findOrderById(orderId);
    if (!order || (!canReadAny && order.userId !== userId)) {
      throw new NotFoundException('Pedido no encontrado.');
    }

    return mapOrderToResponse(order);
  }
}

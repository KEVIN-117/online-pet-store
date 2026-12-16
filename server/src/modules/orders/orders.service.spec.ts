import {
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ORDER_PLACED_EVENT } from '../mail/mail.constants';
import { OrderDao } from './dao/order.dao';
import type { CreateOrderDto } from './dto/create-order.dto';
import type { OrderRecord } from './interfaces/order-records.interface';
import { OrdersService } from './orders.service';

function makeValidDto(): CreateOrderDto {
  return {
    shippingAddress: {
      firstName: 'Ana',
      lastName: 'Pérez',
      email: 'ana@petshop.local',
      phone: '+591 70000000',
      city: 'La Paz',
      address: 'Av. Arce 1234',
      references: 'Piso 3',
    },
    paymentMethod: 'qr',
    acceptTerms: true,
  };
}

function makeOrderRecord(overrides?: Partial<OrderRecord>): OrderRecord {
  return {
    id: 42,
    orderNumber: 'PS-2026-000042',
    userId: 10,
    addressId: 7,
    couponId: null,
    idempotencyKey: 'idem-1',
    status: 'confirmed',
    paymentMethod: 'qr',
    subtotal: 10980,
    discount: 1098,
    shipping: 0,
    total: 9882,
    createdAt: new Date('2026-12-16T04:00:00Z'),
    address: {
      id: 7,
      userId: 10,
      firstName: 'Ana',
      lastName: 'Pérez',
      email: 'ana@petshop.local',
      phone: '+591 70000000',
      city: 'La Paz',
      address: 'Av. Arce 1234',
      references: 'Piso 3',
    },
    items: [
      {
        id: 301,
        orderId: 42,
        variantId: 25,
        productName: 'Croquetas Perro Adulto',
        presentation: '3 kg',
        sku: 'DOG-CROQ-3KG',
        unitPrice: 5490,
        quantity: 2,
        lineTotal: 10980,
      },
    ],
    ...overrides,
  };
}

describe('OrdersService', () => {
  let service: OrdersService;
  let dao: jest.Mocked<OrderDao>;
  let eventEmitter: jest.Mocked<Pick<EventEmitter2, 'emit'>>;

  beforeEach(() => {
    dao = {
      createOrderFromCart: jest.fn(),
      findOrderById: jest.fn(),
      findOrders: jest.fn(),
    } as unknown as jest.Mocked<OrderDao>;
    eventEmitter = {
      emit: jest.fn(),
    };

    service = new OrdersService(dao, eventEmitter as unknown as EventEmitter2);
  });

  it('C1: responde 422 con errors.cart cuando el carrito está vacío', async () => {
    dao.createOrderFromCart.mockResolvedValueOnce({ status: 'empty_cart' });

    try {
      await service.createOrder(10, makeValidDto());
      fail('Debe lanzar 422');
    } catch (err) {
      expect(err).toBeInstanceOf(UnprocessableEntityException);
      const body = (err as UnprocessableEntityException).getResponse() as {
        statusCode: number;
        errors: Record<string, string[]>;
      };
      expect(body.statusCode).toBe(422);
      expect(body.errors.cart[0]).toMatch(/vacío/i);
      expect(eventEmitter.emit).toHaveBeenCalledTimes(0);
    }
  });

  it('C3 y Auditoría: crea el pedido y registra log sin método de pago ni PII', async () => {
    const logSpy = jest
      .spyOn(
        (service as unknown as { logger: { log: (m: string) => void } }).logger,
        'log',
      )
      .mockImplementation(() => undefined);

    dao.createOrderFromCart.mockResolvedValueOnce({
      status: 'created',
      order: makeOrderRecord(),
    });

    const result = await service.createOrder(10, makeValidDto(), '  idem-1  ');

    expect(dao.createOrderFromCart).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 10,
        idempotencyKey: 'idem-1',
        paymentMethod: 'qr',
      }),
    );
    expect(result.orderNumber).toBe('PS-2026-000042');
    expect(result.total).toBe(9882);
    expect(result.items[0].productName).toBe('Croquetas Perro Adulto');

    const logMessage = logSpy.mock.calls[0][0];
    expect(logMessage).toContain('orderId=42');
    expect(logMessage).toContain('orderNumber=PS-2026-000042');
    expect(logMessage).toContain('itemCount=2');
    expect(logMessage).not.toContain('qr');
    expect(logMessage).not.toContain('ana@petshop.local');
    expect(logMessage).not.toContain('+591 70000000');

    expect(eventEmitter.emit).toHaveBeenCalledWith(
      ORDER_PLACED_EVENT,
      expect.objectContaining({
        orderId: 42,
        orderNumber: 'PS-2026-000042',
        customerEmail: 'ana@petshop.local',
        total: 9882,
      }),
    );
  });

  it('C4: responde 409 InsufficientStockErrorResponse nombrando el producto cuando falta stock', async () => {
    dao.createOrderFromCart.mockResolvedValueOnce({
      status: 'insufficient_stock',
      items: [
        {
          variantId: 25,
          sku: 'DOG-CROQ-3KG',
          productName: 'Croquetas Perro Adulto',
          requested: 3,
          available: 1,
        },
      ],
    });

    try {
      await service.createOrder(10, makeValidDto());
      fail('Debe lanzar 409');
    } catch (err) {
      expect(err).toBeInstanceOf(ConflictException);
      const body = (err as ConflictException).getResponse() as {
        statusCode: number;
        items: Array<{
          productName: string;
          requested: number;
          available: number;
        }>;
      };
      expect(body.statusCode).toBe(409);
      expect(body.items[0].productName).toBe('Croquetas Perro Adulto');
      expect(body.items[0].requested).toBe(3);
      expect(body.items[0].available).toBe(1);
      expect(eventEmitter.emit).toHaveBeenCalledTimes(0);
    }
  });

  it('C5: devuelve 404 al consultar un pedido ajeno como customer y 200 como admin (canReadAny)', async () => {
    dao.findOrderById.mockResolvedValue(makeOrderRecord({ userId: 99 }));

    await expect(service.getOrderById(10, false, 42)).rejects.toThrow(
      NotFoundException,
    );

    const asAdmin = await service.getOrderById(10, true, 42);
    expect(asAdmin.id).toBe(42);
  });

  it('C6: en idempotent_replay devuelve el mismo pedido sin volver a emitir log de creación', async () => {
    const logSpy = jest
      .spyOn(
        (service as unknown as { logger: { log: (m: string) => void } }).logger,
        'log',
      )
      .mockImplementation(() => undefined);

    dao.createOrderFromCart.mockResolvedValueOnce({
      status: 'idempotent_replay',
      order: makeOrderRecord(),
    });

    const replayed = await service.createOrder(10, makeValidDto(), 'idem-1');
    expect(replayed.id).toBe(42);
    expect(replayed.orderNumber).toBe('PS-2026-000042');
    expect(logSpy).toHaveBeenCalledTimes(0);
    expect(eventEmitter.emit).toHaveBeenCalledTimes(0);
  });

  it('C6: responde 422 con errors.idempotencyKey cuando la clave viene presente pero inválida', async () => {
    const localDao = { createOrderFromCart: jest.fn() };
    const localEmitter = { emit: jest.fn() };
    const localService = new OrdersService(
      localDao as unknown as OrderDao,
      localEmitter as unknown as EventEmitter2,
    );

    for (const invalid of ['', '   ', 'a'.repeat(129)]) {
      await expect(
        localService.createOrder(10, makeValidDto(), invalid),
      ).rejects.toMatchObject({
        response: { errors: { idempotencyKey: [expect.any(String)] } },
      });
    }
    expect(localDao.createOrderFromCart).toHaveBeenCalledTimes(0);
    expect(localEmitter.emit).toHaveBeenCalledTimes(0);
  });

  it('responde 422 con errors.coupon cuando el cupón aplicado es inválido al confirmar', async () => {
    dao.createOrderFromCart.mockResolvedValueOnce({
      status: 'invalid_coupon',
      message: 'El cupón está vencido.',
    });

    await expect(service.createOrder(10, makeValidDto())).rejects.toMatchObject(
      {
        response: {
          statusCode: 422,
          errors: { coupon: ['El cupón está vencido.'] },
        },
      },
    );
    expect(eventEmitter.emit).toHaveBeenCalledTimes(0);
  });
});

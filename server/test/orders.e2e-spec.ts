import { getQueueToken } from '@nestjs/bullmq';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { envs } from '../src/core/config/envs';
import { PrismaService } from '../src/core/prisma/prisma.service';
import { AuthDao } from '../src/modules/auth/dao/auth.dao';
import { TokenService } from '../src/modules/auth/domain/token.service';
import {
  calculateCartTotals,
  calculateCouponDiscount,
  validateCouponForCart,
} from '../src/modules/cart/domain/cart.domain';
import type { CouponRecord } from '../src/modules/cart/interfaces/cart-records.interface';
import type { MailQueueLike } from '../src/modules/mail/interfaces/mail.interface';
import {
  ORDER_EMAIL_QUEUE,
  SEND_ORDER_CONFIRMATION_JOB,
} from '../src/modules/mail/mail.constants';
import { OrderDao } from '../src/modules/orders/dao/order.dao';
import {
  findInsufficientStockItems,
  formatOrderNumber,
} from '../src/modules/orders/domain/order.domain';
import type {
  CreateOrderOutcome,
  CreateOrderTransactionInput,
  OrderRecord,
} from '../src/modules/orders/interfaces/order-records.interface';

interface FakeVariant {
  id: number;
  productName: string;
  productActive: boolean;
  presentation: string;
  sku: string;
  price: number;
  stock: number;
}

interface FakeCart {
  userId: number;
  couponId: number | null;
  items: Array<{ variantId: number; quantity: number }>;
}

function createInMemoryOrderEnv() {
  let nextOrderId = 1;
  let nextAddressId = 1;
  let nextOrderItemId = 1;

  const variants = new Map<number, FakeVariant>([
    [
      25,
      {
        id: 25,
        productName: 'Croquetas Perro Adulto',
        productActive: true,
        presentation: '3 kg',
        sku: 'DOG-CROQ-3KG',
        price: 5490,
        stock: 5,
      },
    ],
    [
      26,
      {
        id: 26,
        productName: 'Arena Sanitaria',
        productActive: true,
        presentation: '5 kg',
        sku: 'CAT-ARENA-5KG',
        price: 2500,
        stock: 2,
      },
    ],
  ]);

  const coupons = new Map<number, CouponRecord>([
    [
      1,
      {
        id: 1,
        code: 'BIENVENIDA10',
        type: 'percent',
        value: 10,
        minPurchase: 5000,
        maxUses: 5,
        usedCount: 0,
        active: true,
        startsAt: new Date(Date.now() - 60_000),
        expiresAt: new Date(Date.now() + 86_400_000),
      },
    ],
  ]);

  const carts = new Map<number, FakeCart>();
  const orders = new Map<number, OrderRecord>();

  const orderDao = {
    createOrderFromCart: jest.fn(
      async (
        input: CreateOrderTransactionInput,
      ): Promise<CreateOrderOutcome> => {
        if (input.idempotencyKey !== null) {
          for (const existing of orders.values()) {
            if (
              existing.userId === input.userId &&
              existing.idempotencyKey === input.idempotencyKey
            ) {
              return { status: 'idempotent_replay', order: existing };
            }
          }
        }

        const cart = carts.get(input.userId);
        if (!cart || cart.items.length === 0) {
          return { status: 'empty_cart' };
        }

        const candidates = cart.items.map((item) => {
          const v = variants.get(item.variantId);
          return {
            variantId: item.variantId,
            sku: v?.sku ?? 'UNKNOWN',
            productName: v?.productName ?? `Variante #${item.variantId}`,
            productActive: Boolean(v?.productActive),
            requested: item.quantity,
            available: v?.stock ?? 0,
          };
        });

        const failures = findInsufficientStockItems(candidates);
        if (failures.length > 0) {
          return { status: 'insufficient_stock', items: failures };
        }

        const lines = cart.items.map((item) => {
          const v = variants.get(item.variantId)!;
          return {
            variant: v,
            quantity: item.quantity,
          };
        });

        const rawSubtotal = lines.reduce(
          (sum, l) => sum + l.variant.price * l.quantity,
          0,
        );

        let discountCents = 0;
        let usedCoupon: CouponRecord | null = null;
        if (cart.couponId !== null) {
          const coupon = coupons.get(cart.couponId);
          if (!coupon) {
            return {
              status: 'invalid_coupon',
              message: 'El cupón aplicado ya no existe.',
            };
          }
          const err = validateCouponForCart(coupon, rawSubtotal);
          if (err) {
            return { status: 'invalid_coupon', message: err };
          }
          discountCents = calculateCouponDiscount(coupon, rawSubtotal);
          usedCoupon = coupon;
        }

        const totals = calculateCartTotals(
          lines.map((l) => ({
            unitPrice: l.variant.price,
            quantity: l.quantity,
          })),
          {
            discountCents,
            shippingFlatRateCents: envs.SHIPPING_FLAT_RATE_CENTS,
            shippingFreeThresholdCents: envs.SHIPPING_FREE_THRESHOLD_CENTS,
          },
        );

        // Descontar stock + incrementar cupón + vaciar carrito
        for (const l of lines) {
          l.variant.stock -= l.quantity;
        }
        if (usedCoupon) {
          usedCoupon.usedCount += 1;
        }

        const orderId = nextOrderId++;
        const addressId = nextAddressId++;
        const createdAt = new Date();
        const order: OrderRecord = {
          id: orderId,
          orderNumber: formatOrderNumber(orderId, createdAt),
          userId: input.userId,
          addressId,
          couponId: usedCoupon ? usedCoupon.id : null,
          idempotencyKey: input.idempotencyKey,
          status: 'confirmed',
          paymentMethod: input.paymentMethod,
          subtotal: totals.subtotal,
          discount: totals.discount,
          shipping: totals.shipping,
          total: totals.total,
          createdAt,
          address: {
            id: addressId,
            userId: input.userId,
            ...input.shippingAddress,
          },
          items: lines.map((l) => ({
            id: nextOrderItemId++,
            orderId,
            variantId: l.variant.id,
            productName: l.variant.productName,
            presentation: l.variant.presentation,
            sku: l.variant.sku,
            unitPrice: l.variant.price,
            quantity: l.quantity,
            lineTotal: l.variant.price * l.quantity,
          })),
        };

        orders.set(orderId, order);
        cart.items = [];
        cart.couponId = null;

        return { status: 'created', order };
      },
    ),
    findOrderById: jest.fn(async (orderId: number) => {
      return orders.get(orderId) ?? null;
    }),
    findOrders: jest.fn(
      async (options: { userId?: number; page: number; limit: number }) => {
        const all = Array.from(orders.values())
          .filter(
            (o) => options.userId === undefined || o.userId === options.userId,
          )
          .sort((a, b) => b.id - a.id);
        const offset = (options.page - 1) * options.limit;
        return {
          data: all.slice(offset, offset + options.limit),
          total: all.length,
        };
      },
    ),
  };

  return { variants, coupons, carts, orders, orderDao };
}

const VALID_CHECKOUT_BODY = {
  shippingAddress: {
    firstName: 'Ana',
    lastName: 'Pérez',
    email: 'ana@petshop.local',
    phone: '+591 70000000',
    city: 'La Paz',
    address: 'Av. Arce 1234',
    references: 'Edificio central, piso 3',
  },
  paymentMethod: 'qr',
  acceptTerms: true,
};

describe('Orders (/api/v1/orders) (e2e)', () => {
  let app: INestApplication;
  let env: ReturnType<typeof createInMemoryOrderEnv>;
  const tokenService = new TokenService('test-e2e-orders-jwt-secret-32chars!');

  beforeEach(async () => {
    env = createInMemoryOrderEnv();

    const authDao = {
      getUserAuthContext: jest.fn(async (userId: number) => {
        if (userId === 10 || userId === 20) {
          return {
            id: userId,
            name: `Cliente ${userId}`,
            email: `cliente${userId}@petshop.local`,
            active: true,
            permissionVersion: 1,
            roles: ['customer'],
            permissions: [
              'cart:manage:own',
              'orders:create:own',
              'orders:read:own',
            ],
          };
        }
        if (userId === 99) {
          return {
            id: 99,
            name: 'Order Manager',
            email: 'manager@petshop.local',
            active: true,
            permissionVersion: 1,
            roles: ['order_manager'],
            permissions: ['orders:read:all'],
          };
        }
        if (userId === 88) {
          return {
            id: 88,
            name: 'Catalog Manager',
            email: 'catalog@petshop.local',
            active: true,
            permissionVersion: 1,
            roles: ['catalog_manager'],
            permissions: ['products:read'],
          };
        }
        return null;
      }),
      revokeAllUserRefreshTokens: jest.fn(async () => undefined),
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({ onModuleDestroy: jest.fn() })
      .overrideProvider(TokenService)
      .useValue(tokenService)
      .overrideProvider(AuthDao)
      .useValue(authDao)
      .overrideProvider(OrderDao)
      .useValue(env.orderDao)
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  it('Seguridad, C1 y C2: 401 sin sesión, 403 sin permiso, 422 en carrito vacío y validación de campos', async () => {
    // 401 sin sesión
    await request(app.getHttpServer())
      .post('/api/v1/orders')
      .send(VALID_CHECKOUT_BODY)
      .expect(401);
    await request(app.getHttpServer()).get('/api/v1/orders').expect(401);
    await request(app.getHttpServer()).get('/api/v1/orders/1').expect(401);

    // 403 sin permiso orders:create:own (order_manager solo lee)
    const managerToken = tokenService.signAccessToken({
      sub: 99,
      permVersion: 1,
    });
    await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${managerToken}`)
      .send(VALID_CHECKOUT_BODY)
      .expect(403);

    // 403 sin permiso orders:read:own ni orders:read:all (catalog_manager)
    const catalogToken = tokenService.signAccessToken({
      sub: 88,
      permVersion: 1,
    });
    await request(app.getHttpServer())
      .get('/api/v1/orders')
      .set('Authorization', `Bearer ${catalogToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .get('/api/v1/orders/1')
      .set('Authorization', `Bearer ${catalogToken}`)
      .expect(403);

    const customerToken = tokenService.signAccessToken({
      sub: 10,
      permVersion: 1,
    });

    // Validación de parámetros de consulta y path -> 422
    await request(app.getHttpServer())
      .get('/api/v1/orders?limit=49')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(422);
    await request(app.getHttpServer())
      .get('/api/v1/orders/abc')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(422);
    await request(app.getHttpServer())
      .get('/api/v1/orders/0')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(422);

    // C2: campos requeridos de shippingAddress faltantes -> 422
    const missingAddress = await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        shippingAddress: {
          firstName: '',
          lastName: 'Pérez',
          email: 'correo-invalido',
          phone: '123',
          city: '',
          address: 'ab',
        },
        paymentMethod: 'qr',
        acceptTerms: true,
      })
      .expect(422);
    const shippingErrors = missingAddress.body.errors
      .shippingAddress as string[];
    expect(shippingErrors.some((msg) => /nombre/i.test(msg))).toBe(true);
    expect(shippingErrors.some((msg) => /correo/i.test(msg))).toBe(true);
    expect(shippingErrors.some((msg) => /ciudad/i.test(msg))).toBe(true);

    // C2: acceptTerms false + paymentMethod inválido -> 422
    const invalidPayload = await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        ...VALID_CHECKOUT_BODY,
        paymentMethod: 'crypto',
        acceptTerms: false,
      })
      .expect(422);
    expect(invalidPayload.body.errors.paymentMethod[0]).toMatch(
      /card, qr, transfer/i,
    );
    expect(invalidPayload.body.errors.acceptTerms[0]).toMatch(/términos/i);

    // C1: carrito vacío -> 422
    const emptyRes = await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(VALID_CHECKOUT_BODY)
      .expect(422);
    expect(emptyRes.body.errors.cart[0]).toMatch(/vacío/i);
  });

  it('C3, C4, C5 y C6: crea pedido descontando stock y vaciando carrito, soporta Idempotency-Key, rechaza 409 si falta stock y aísla pedidos por usuario', async () => {
    const token10 = tokenService.signAccessToken({ sub: 10, permVersion: 1 });
    const token20 = tokenService.signAccessToken({ sub: 20, permVersion: 1 });
    const managerToken = tokenService.signAccessToken({
      sub: 99,
      permVersion: 1,
    });

    // Cliente 10 tiene 2 unidades de variante 25 (stock 5) y cupón BIENVENIDA10
    env.carts.set(10, {
      userId: 10,
      couponId: 1,
      items: [{ variantId: 25, quantity: 2 }],
    });

    // C3: crear pedido con Idempotency-Key
    const created = await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${token10}`)
      .set('Idempotency-Key', 'checkout-req-001')
      .send(VALID_CHECKOUT_BODY)
      .expect(201);

    expect(created.body.orderNumber).toMatch(/^PS-\d{4}-\d{6}$/);
    expect(created.body.subtotal).toBe(10980);
    expect(created.body.discount).toBe(1098);
    expect(created.body.shipping).toBe(0);
    expect(created.body.total).toBe(9882);
    expect(created.body.items[0].productName).toBe('Croquetas Perro Adulto');
    // Stock bajó de 5 a 3, cupón usedCount subió a 1, carrito quedó vacío
    expect(env.variants.get(25)!.stock).toBe(3);
    expect(env.coupons.get(1)!.usedCount).toBe(1);
    expect(env.carts.get(10)!.items).toEqual([]);

    // SRV-010 C1: al terminar POST /api/v1/orders existe 1 job de correo en la cola
    const mailQueue = app.get<MailQueueLike>(getQueueToken(ORDER_EMAIL_QUEUE));
    const jobsAfterCreate = mailQueue.getJobs?.() ?? [];
    expect(jobsAfterCreate).toHaveLength(1);
    expect(jobsAfterCreate[0].name).toBe(SEND_ORDER_CONFIRMATION_JOB);
    expect(jobsAfterCreate[0].data.orderNumber).toBe(created.body.orderNumber);
    expect(jobsAfterCreate[0].data.customerEmail).toBe('ana@petshop.local');
    expect(jobsAfterCreate[0].opts?.jobId).toBe(
      `order-confirmation-${created.body.id}`,
    );

    // C6: reintento con el mismo Idempotency-Key devuelve el mismo pedido sin descontar stock ni duplicar job
    const replayed = await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${token10}`)
      .set('Idempotency-Key', 'checkout-req-001')
      .send(VALID_CHECKOUT_BODY)
      .expect(201);

    expect(replayed.body.id).toBe(created.body.id);
    expect(replayed.body.orderNumber).toBe(created.body.orderNumber);
    expect(env.variants.get(25)!.stock).toBe(3);
    expect(mailQueue.getJobs?.() ?? []).toHaveLength(1);

    // C4: Cliente 20 intenta comprar 4 unidades de variante 25 (solo quedan 3) -> 409 nombrando producto
    env.carts.set(20, {
      userId: 20,
      couponId: null,
      items: [{ variantId: 25, quantity: 4 }],
    });

    const conflict = await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${token20}`)
      .send(VALID_CHECKOUT_BODY)
      .expect(409);

    expect(conflict.body.items[0].productName).toBe('Croquetas Perro Adulto');
    expect(conflict.body.items[0].requested).toBe(4);
    expect(conflict.body.items[0].available).toBe(3);
    // Stock y carrito de cliente 20 intactos tras 409 y no se encola ningún correo nuevo
    expect(env.variants.get(25)!.stock).toBe(3);
    expect(env.carts.get(20)!.items).toHaveLength(1);
    expect(mailQueue.getJobs?.() ?? []).toHaveLength(1);

    // C5: Cliente 20 no puede ver el pedido de Cliente 10 (404); Cliente 10 y manager sí (200)
    await request(app.getHttpServer())
      .get(`/api/v1/orders/${created.body.id}`)
      .set('Authorization', `Bearer ${token20}`)
      .expect(404);

    const ownOrder = await request(app.getHttpServer())
      .get(`/api/v1/orders/${created.body.id}`)
      .set('Authorization', `Bearer ${token10}`)
      .expect(200);
    expect(ownOrder.body.id).toBe(created.body.id);

    const managerList = await request(app.getHttpServer())
      .get('/api/v1/orders')
      .set('Authorization', `Bearer ${managerToken}`)
      .expect(200);
    expect(managerList.body.data).toHaveLength(1);
    expect(managerList.body.meta.total).toBe(1);
  });
  it('C4 concurrente: dos checkouts simultáneos sobre la última unidad producen un 201 y un 409 sin tocar el carrito del perdedor', async () => {
    const token10 = tokenService.signAccessToken({ sub: 10, permVersion: 1 });
    const token20 = tokenService.signAccessToken({ sub: 20, permVersion: 1 });
    const lastUnit = env.variants.get(26)!;
    lastUnit.stock = 1;

    for (const userId of [10, 20]) {
      env.carts.set(userId, {
        userId,
        couponId: null,
        items: [{ variantId: 26, quantity: 1 }],
      });
    }

    const [res10, res20] = await Promise.all([
      request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${token10}`)
        .send(VALID_CHECKOUT_BODY),
      request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${token20}`)
        .send(VALID_CHECKOUT_BODY),
    ]);

    const statuses = [res10.status, res20.status].sort();
    expect(statuses).toEqual([201, 409]);

    const loser = res10.status === 409 ? res10 : res20;
    const loserUserId = res10.status === 409 ? 10 : 20;
    expect(loser.body.items[0].sku).toBe('CAT-ARENA-5KG');
    expect(loser.body.items[0].productName).toBe('Arena Sanitaria');
    expect(lastUnit.stock).toBe(0);
    expect(env.carts.get(loserUserId)!.items).toHaveLength(1);
    expect(env.orders.size).toBe(1);
  });

  it('C5 paginación: ?page=2&limit=2 con 3 pedidos devuelve 1 ítem y meta coherente', async () => {
    const token10 = tokenService.signAccessToken({ sub: 10, permVersion: 1 });

    for (let i = 0; i < 3; i++) {
      env.carts.set(10, {
        userId: 10,
        couponId: null,
        items: [{ variantId: 25, quantity: 1 }],
      });
      await request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${token10}`)
        .send(VALID_CHECKOUT_BODY)
        .expect(201);
    }

    const page = await request(app.getHttpServer())
      .get('/api/v1/orders?page=2&limit=2')
      .set('Authorization', `Bearer ${token10}`)
      .expect(200);

    expect(page.body.data).toHaveLength(1);
    expect(page.body.meta).toEqual({
      page: 2,
      limit: 2,
      total: 3,
      totalPages: 2,
    });
  });

  it('C6: Idempotency-Key presente pero vacía o de más de 128 caracteres responde 422 con errors.idempotencyKey', async () => {
    const token10 = tokenService.signAccessToken({ sub: 10, permVersion: 1 });
    env.carts.set(10, {
      userId: 10,
      couponId: null,
      items: [{ variantId: 25, quantity: 1 }],
    });

    for (const key of ['   ', 'a'.repeat(129)]) {
      const res = await request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${token10}`)
        .set('Idempotency-Key', key)
        .send(VALID_CHECKOUT_BODY)
        .expect(422);
      expect(res.body.errors.idempotencyKey[0]).toMatch(/1 y 128/);
    }
    expect(env.orders.size).toBe(0);
  });

  it('C6: Idempotency-Key es independiente entre usuarios distintos usando la misma clave', async () => {
    const token10 = tokenService.signAccessToken({ sub: 10, permVersion: 1 });
    const token20 = tokenService.signAccessToken({ sub: 20, permVersion: 1 });

    env.carts.set(10, {
      userId: 10,
      couponId: null,
      items: [{ variantId: 25, quantity: 1 }],
    });
    env.carts.set(20, {
      userId: 20,
      couponId: null,
      items: [{ variantId: 25, quantity: 1 }],
    });

    const order10 = await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${token10}`)
      .set('Idempotency-Key', 'shared-key-001')
      .send(VALID_CHECKOUT_BODY)
      .expect(201);

    const order20 = await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${token20}`)
      .set('Idempotency-Key', 'shared-key-001')
      .send(VALID_CHECKOUT_BODY)
      .expect(201);

    expect(order10.body.id).not.toBe(order20.body.id);
    expect(env.orders.size).toBe(2);
    expect(env.variants.get(25)!.stock).toBe(3);
  });
});

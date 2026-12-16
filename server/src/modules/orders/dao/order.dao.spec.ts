import { PrismaService } from '../../../core/prisma/prisma.service';
import type { CreateOrderTransactionInput } from '../interfaces/order-records.interface';
import { OrderDao } from './order.dao';

type Row = Record<string, unknown>;
type Predicate = (row: Row) => boolean;

interface FakeState {
  variants: Map<number, Row>;
  coupons: Map<number, Row>;
  orders: Map<number, Row>;
  cartItems: Map<number, Row>;
  carts: Map<number, Row>;
}

function cloneTable(table: Map<number, Row>): Map<number, Row> {
  return new Map(
    Array.from(table.entries()).map(([id, row]) => [id, { ...row }]),
  );
}

function createFake(options: {
  onVariantRead?: (state: FakeState) => void;
  onCouponRead?: (state: FakeState) => void;
  onOrderRead?: (state: FakeState, reads: number) => void;
  couponUsedCount?: number;
  couponMaxUses?: number | null;
}) {
  const state: FakeState = {
    variants: new Map([
      [
        1,
        {
          id: 1,
          productId: 1,
          sku: 'A',
          presentation: '1 kg',
          price: 1000,
          stock: 5,
        },
      ],
      [
        2,
        {
          id: 2,
          productId: 2,
          sku: 'B',
          presentation: '2 kg',
          price: 2000,
          stock: 1,
        },
      ],
    ]),
    coupons: new Map([
      [
        1,
        {
          id: 1,
          code: 'PROMO',
          type: 'fixed',
          value: 100,
          minPurchase: 0,
          maxUses: options.couponMaxUses ?? 1,
          usedCount: options.couponUsedCount ?? 0,
          active: true,
          startsAt: null,
          expiresAt: null,
        },
      ],
    ]),
    orders: new Map(),
    cartItems: new Map([
      [1, { id: 1, cartId: 1, variantId: 1, quantity: 2 }],
      [2, { id: 2, cartId: 1, variantId: 2, quantity: 1 }],
    ]),
    carts: new Map([[1, { id: 1, userId: 10, couponId: null }]]),
  };
  const products = new Map<number, Row>([
    [1, { id: 1, name: 'Croquetas', active: true }],
    [2, { id: 2, name: 'Arena', active: true }],
  ]);
  let sequence = 100;

  const windows: string[] = [];
  const events: string[] = [];
  const poolUsesInsideTransaction: string[] = [];
  let insideTransaction = false;
  const allQueries: string[] = [];
  let orderReads = 0;

  function collection(
    table: Map<number, Row>,
    filters: Predicate[] = [],
    window: { limit?: number; offset?: number } = {},
  ) {
    const matches = () => {
      const all = Array.from(table.values())
        .filter((row) => filters.every((f) => f(row)))
        .sort((a, b) => Number(b.id) - Number(a.id));
      const start = window.offset ?? 0;
      return window.limit === undefined
        ? all.slice(start)
        : all.slice(start, start + window.limit);
    };
    const self = {
      where: (arg: unknown) => {
        if (typeof arg === 'function') {
          const accessor = new Proxy(
            {},
            {
              get: (_t, field: string) => ({
                gte:
                  (n: number): Predicate =>
                  (row) =>
                    Number(row[field]) >= n,
                lt:
                  (n: number): Predicate =>
                  (row) =>
                    Number(row[field]) < n,
                in:
                  (values: number[]): Predicate =>
                  (row) =>
                    values.includes(Number(row[field])),
              }),
            },
          );
          const predicate = arg(accessor) as Predicate;
          return collection(table, [...filters, predicate], window);
        }
        const shorthand = arg as Row;
        return collection(
          table,
          [
            ...filters,
            (row) => Object.entries(shorthand).every(([k, v]) => row[k] === v),
          ],
          window,
        );
      },
      first: async () => {
        if (table === state.orders) {
          orderReads += 1;
          options.onOrderRead?.(state, orderReads);
        }
        const found = matches()[0];
        if (table === state.carts) {
          events.push('cart-read');
        }
        if (!found) {
          return null;
        }
        const row = { ...found };
        if (table === state.variants && row.id === 2) {
          options.onVariantRead?.(state);
        }
        if (table === state.coupons) {
          options.onCouponRead?.(state);
        }
        return row;
      },
      all: async () => {
        allQueries.push(tableName(table));
        return matches();
      },
      update: async (values: Row) => {
        const row = matches()[0];
        if (!row) {
          return null;
        }
        Object.assign(row, values);
        return row;
      },
      updateAll: async (
        build: (
          model: Record<string, string>,
          tools: { fns: { raw: unknown } },
        ) => Row,
      ) => {
        const updated: Row[] = [];
        for (const row of matches()) {
          const raw = (
            strings: TemplateStringsArray,
            ...values: unknown[]
          ) => ({
            returns: () => ({ sign: strings[1]?.trim(), amount: values[1] }),
          });
          const patch = build(new Proxy({}, { get: (_t, f: string) => f }), {
            fns: { raw },
          });
          for (const [field, expr] of Object.entries(patch)) {
            const { sign, amount } = expr as unknown as {
              sign: string;
              amount: number;
            };
            const current = Number(row[field]);
            row[field] = sign === '-' ? current - amount : current + amount;
          }
          updated.push(row);
        }
        return updated;
      },
      delete: async () => {
        for (const row of matches()) {
          table.delete(row.id as number);
        }
        return null;
      },
      create: async (values: Row) => {
        const row = { id: ++sequence, createdAt: new Date(), ...values };
        table.set(row.id as number, row);
        return row;
      },
      orderBy: () => self,
      limit: (n: number) => {
        windows.push(`limit:${n}`);
        return collection(table, filters, { ...window, limit: n });
      },
      offset: (n: number) => {
        windows.push(`offset:${n}`);
        return collection(table, filters, { ...window, offset: n });
      },
      aggregate: async () => ({
        total: Array.from(table.values()).filter((row) =>
          filters.every((f) => f(row)),
        ).length,
      }),
    };
    return self;
  }

  const addresses = new Map<number, Row>([
    [
      1,
      {
        id: 1,
        userId: 10,
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.c',
        phone: '1',
        city: 'c',
        address: 'a',
        references: null,
      },
    ],
  ]);
  const orderItems = new Map<number, Row>();
  const tableNames = new Map<Map<number, Row>, string>([
    [state.variants, 'ProductVariant'],
    [state.coupons, 'Coupon'],
    [state.orders, 'Order'],
    [state.cartItems, 'CartItem'],
    [state.carts, 'Cart'],
    [addresses, 'Address'],
    [orderItems, 'OrderItem'],
  ]);
  function tableName(table: Map<number, Row>): string {
    return tableNames.get(table) ?? 'unknown';
  }

  const tx = {
    raw: {
      sql: (_strings: TemplateStringsArray, ...values: unknown[]) => ({
        affectedCount: () => ({ build: () => ({ values }) }),
      }),
    },
    execute: async (plan: { values: unknown[] }) => {
      events.push(`lock:${plan.values.join(',')}`);
      return {};
    },
    orm: {
      public: {
        Cart: collection(state.carts),
        CartItem: collection(state.cartItems),
        ProductVariant: collection(state.variants),
        Product: collection(products),
        Coupon: collection(state.coupons),
        Address: collection(addresses),
        Order: collection(state.orders),
        OrderItem: collection(orderItems),
      },
    },
  };

  const client = {
    transaction: async <T>(callback: (t: typeof tx) => Promise<T>) => {
      const snapshot = {
        variants: cloneTable(state.variants),
        coupons: cloneTable(state.coupons),
        orders: cloneTable(state.orders),
        cartItems: cloneTable(state.cartItems),
        carts: cloneTable(state.carts),
      };
      insideTransaction = true;
      try {
        const result = await callback(tx);
        insideTransaction = false;
        return result;
      } catch (error) {
        insideTransaction = false;
        state.variants.clear();
        snapshot.variants.forEach((v, k) => state.variants.set(k, v));
        state.coupons.clear();
        snapshot.coupons.forEach((v, k) => state.coupons.set(k, v));
        state.orders.clear();
        snapshot.orders.forEach((v, k) => state.orders.set(k, v));
        state.cartItems.clear();
        snapshot.cartItems.forEach((v, k) => state.cartItems.set(k, v));
        throw error;
      }
    },
    raw: tx.raw,
    execute: tx.execute,
    orm: tx.orm,
  };

  const prisma = {
    client,
    get orm() {
      if (insideTransaction) {
        poolUsesInsideTransaction.push('orm');
      }
      return tx.orm;
    },
  } as unknown as PrismaService;
  return {
    state,
    windows,
    events,
    allQueries,
    poolUsesInsideTransaction,
    dao: new OrderDao(prisma),
  };
}

const INPUT: CreateOrderTransactionInput = {
  userId: 10,
  idempotencyKey: null,
  paymentMethod: 'qr',
  shippingAddress: {
    firstName: 'Ana',
    lastName: 'Pérez',
    email: 'ana@petshop.local',
    phone: '+591 70000000',
    city: 'La Paz',
    address: 'Av. Arce 1234',
    references: null,
  },
};

describe('OrderDao.createOrderFromCart (decremento atómico de stock)', () => {
  it('devuelve insufficient_stock con rollback completo si el stock se agota entre la lectura y el decremento', async () => {
    const { state, dao } = createFake({
      onVariantRead: (s) => {
        const variantB = s.variants.get(2);
        if (variantB) {
          variantB.stock = 0;
        }
      },
    });

    const outcome = await dao.createOrderFromCart(INPUT);

    expect(outcome).toEqual({
      status: 'insufficient_stock',
      items: [
        {
          variantId: 2,
          sku: 'B',
          productName: 'Arena',
          requested: 1,
          available: 0,
        },
      ],
    });
    expect(state.variants.get(1)?.stock).toBe(5);
    expect(state.cartItems.size).toBe(2);
    expect(state.orders.size).toBe(0);
  });

  it('crea el pedido y descuenta el stock exacto cuando hay disponibilidad', async () => {
    const { state, dao } = createFake({});

    const outcome = await dao.createOrderFromCart(INPUT);

    expect(outcome.status).toBe('created');
    expect(state.variants.get(1)?.stock).toBe(3);
    expect(state.variants.get(2)?.stock).toBe(0);
  });

  it('devuelve invalid_coupon con rollback si el cupón se agota durante la carrera', async () => {
    const { state, dao } = createFake({
      couponMaxUses: 1,
      onCouponRead: (s) => {
        const coupon = s.coupons.get(1);
        if (coupon) {
          coupon.usedCount = 1;
        }
      },
    });
    state.carts.set(1, { id: 1, userId: 10, couponId: 1 });

    const outcome = await dao.createOrderFromCart(INPUT);

    expect(outcome.status).toBe('invalid_coupon');
    expect(state.variants.get(1)?.stock).toBe(5);
    expect(state.orders.size).toBe(0);
  });
});

describe('OrderDao.createOrderFromCart (serialización por usuario)', () => {
  it('toma el lock advisory del usuario antes de leer el carrito', async () => {
    const { events, dao } = createFake({});

    await dao.createOrderFromCart(INPUT);

    expect(events[0]).toMatch(/^lock:.*\b10$/);
    expect(events.indexOf('cart-read')).toBeGreaterThan(0);
  });

  it('si el resultado no es created y la clave ya tiene pedido, devuelve el replay en vez del rechazo', async () => {
    const { state, dao } = createFake({
      onOrderRead: (s, reads) => {
        if (reads === 3) {
          s.orders.set(7, {
            id: 7,
            orderNumber: 'PS-2026-000007',
            userId: 10,
            addressId: 1,
            couponId: null,
            idempotencyKey: 'key-1',
            status: 'confirmed',
            paymentMethod: 'qr',
            subtotal: 1,
            discount: 0,
            shipping: 0,
            total: 1,
            createdAt: new Date(),
          });
        }
      },
    });
    state.cartItems.clear();

    const outcome = await dao.createOrderFromCart({
      ...INPUT,
      idempotencyKey: 'key-1',
    });

    expect(outcome.status).toBe('idempotent_replay');
  });
});

describe('OrderDao.createOrderFromCart (conexiones del pool)', () => {
  it('el replay detectado dentro de la transacción no usa this.prisma hasta después del commit', async () => {
    const { dao, poolUsesInsideTransaction } = createFake({
      onOrderRead: (s, reads) => {
        if (reads === 2) {
          s.orders.set(7, {
            id: 7,
            orderNumber: 'PS-2026-000007',
            userId: 10,
            addressId: 1,
            couponId: null,
            idempotencyKey: 'key-1',
            status: 'confirmed',
            paymentMethod: 'qr',
            subtotal: 1,
            discount: 0,
            shipping: 0,
            total: 1,
            createdAt: new Date(),
          });
        }
      },
    });

    const outcome = await dao.createOrderFromCart({
      ...INPUT,
      idempotencyKey: 'key-1',
    });

    expect(outcome.status).toBe('idempotent_replay');
    expect(poolUsesInsideTransaction).toEqual([]);
  });
});

describe('OrderDao.findOrders (paginación en BD)', () => {
  it('pide solo la página a la BD y calcula el total con una consulta aparte', async () => {
    const { state, windows, dao } = createFake({});
    state.carts.clear();
    const baseOrder = {
      userId: 10,
      addressId: 1,
      couponId: null,
      idempotencyKey: null,
      status: 'confirmed',
      paymentMethod: 'qr',
      subtotal: 1,
      discount: 0,
      shipping: 0,
      total: 1,
      createdAt: new Date(),
    };
    for (let i = 1; i <= 3; i++) {
      state.orders.set(i, { ...baseOrder, id: i, orderNumber: `PS-${i}` });
    }

    const result = await dao.findOrders({ userId: 10, page: 2, limit: 2 });

    expect(result.total).toBe(3);
    expect(windows).toEqual(['limit:2', 'offset:2']);
  });

  it('hidrata la página con una sola consulta de direcciones y una de ítems', async () => {
    const { state, allQueries, dao } = createFake({});
    state.carts.clear();
    for (let i = 1; i <= 2; i++) {
      state.orders.set(i, {
        id: i,
        orderNumber: `PS-${i}`,
        userId: 10,
        addressId: 1,
        couponId: null,
        idempotencyKey: null,
        status: 'confirmed',
        paymentMethod: 'qr',
        subtotal: 1,
        discount: 0,
        shipping: 0,
        total: 1,
        createdAt: new Date(),
      });
    }

    const result = await dao.findOrders({ userId: 10, page: 1, limit: 2 });

    expect(result.data).toHaveLength(2);
    expect(allQueries.filter((q) => q === 'Address')).toHaveLength(1);
    expect(allQueries.filter((q) => q === 'OrderItem')).toHaveLength(1);
  });

  it('lanza error ante un estado de pedido desconocido en vez de normalizarlo en silencio', async () => {
    const { state, dao } = createFake({});
    state.orders.set(1, {
      id: 1,
      orderNumber: 'PS-1',
      userId: 10,
      addressId: 1,
      couponId: null,
      idempotencyKey: null,
      status: 'weird',
      paymentMethod: 'qr',
      subtotal: 1,
      discount: 0,
      shipping: 0,
      total: 1,
      createdAt: new Date(),
    });

    await expect(
      dao.findOrders({ userId: 10, page: 1, limit: 2 }),
    ).rejects.toThrow(/weird/);
  });
});

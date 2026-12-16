import { Test, TestingModule } from '@nestjs/testing';
import { PrismaModule } from '../src/core/prisma/prisma.module';
import { PrismaService } from '../src/core/prisma/prisma.service';
import { OrderDao } from '../src/modules/orders/dao/order.dao';
import type { CreateOrderTransactionInput } from '../src/modules/orders/interfaces/order-records.interface';

const describeWithDb = process.env['DATABASE_URL'] ? describe : describe.skip;
const LOCK_WAIT_TIMEOUT_MS = 2_500;
const LOCK_TEST_TIMEOUT_MS = 10_000;

describeWithDb('OrderDao contra PostgreSQL (e2e)', () => {
  let moduleRef: TestingModule | undefined;
  let prisma: PrismaService;
  let orderDao: OrderDao;
  const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;

  const userIds: number[] = [];
  const couponIds: number[] = [];
  const variantIds: number[] = [];
  let petTypeId = 0;
  let categoryId = 0;
  let brandId = 0;
  let productId = 0;
  let sequence = 0;

  function checkoutInput(userId: number): CreateOrderTransactionInput {
    return {
      userId,
      idempotencyKey: null,
      paymentMethod: 'qr',
      shippingAddress: {
        firstName: 'Ana',
        lastName: 'Pérez',
        email: `ana-${suffix}@petshop.local`,
        phone: '+591 70000000',
        city: 'La Paz',
        address: 'Av. Arce 1234',
        references: null,
      },
    };
  }

  async function createUser(): Promise<number> {
    sequence += 1;
    const user = await prisma.orm.public.User.create({
      name: `Cliente ${sequence}`,
      email: `orders-dao-${suffix}-${sequence}@petshop.local`,
      passwordHash: 'x',
    });
    userIds.push(user.id);
    return user.id;
  }

  async function createVariant(stock: number, price = 1000): Promise<number> {
    sequence += 1;
    const variant = await prisma.orm.public.ProductVariant.create({
      productId,
      presentation: '1 kg',
      sku: `SKU-${suffix}-${sequence}`,
      price,
      stock,
    });
    variantIds.push(variant.id);
    return variant.id;
  }

  async function createCoupon(
    maxUses: number | null,
    usedCount: number,
  ): Promise<number> {
    sequence += 1;
    const coupon = await prisma.orm.public.Coupon.create({
      code: `CUP-${suffix}-${sequence}`,
      type: 'fixed',
      value: 100,
      minPurchase: 0,
      maxUses,
      usedCount,
      active: true,
    });
    couponIds.push(coupon.id);
    return coupon.id;
  }

  async function fillCart(
    userId: number,
    variantId: number,
    quantity: number,
    couponId: number | null = null,
  ): Promise<void> {
    const existing = await prisma.orm.public.Cart.where({ userId }).first();
    const cart =
      existing ?? (await prisma.orm.public.Cart.create({ userId, couponId }));
    await prisma.orm.public.CartItem.create({
      cartId: cart.id,
      variantId,
      quantity,
    });
  }

  async function stockOf(variantId: number): Promise<number> {
    const variant = await prisma.orm.public.ProductVariant.where({
      id: variantId,
    }).first();
    return variant?.stock ?? -1;
  }

  async function cartItemCount(userId: number): Promise<number> {
    const cart = await prisma.orm.public.Cart.where({ userId }).first();
    if (!cart) {
      return 0;
    }
    const items = await prisma.orm.public.CartItem.where({
      cartId: cart.id,
    }).all();
    return items.length;
  }

  async function lockVariantRow(
    variantId: number,
    nextStock: number,
  ): Promise<{ pid: number; release: () => void; done: Promise<number> }> {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    let markLocked: (pid: number) => void = () => undefined;
    const locked = new Promise<number>((resolve) => {
      markLocked = resolve;
    });

    const done = prisma.client.transaction(async (tx) => {
      const pidRows = await tx.query(
        tx.raw.sql`SELECT pg_backend_pid()::int AS pid`
          .returnsRow({ pid: { codecId: 'pg/int4@1', nullable: false } })
          .build(),
      );
      const pid = pidRows[0]?.pid;
      if (!pid) {
        throw new Error('No se pudo obtener pg_backend_pid() del bloqueador');
      }
      await tx.orm.public.ProductVariant.where({ id: variantId }).update({
        stock: nextStock,
      });
      markLocked(pid);
      await gate;
      return pid;
    });

    const pid = await Promise.race([locked, done]);
    return { pid, release, done };
  }

  async function waitForBackendBlockedBy(
    blockerPid: number,
    timeoutMs = LOCK_WAIT_TIMEOUT_MS,
  ): Promise<void> {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const rows = await prisma.client.query(
        prisma.client.raw
          .sql`SELECT count(*)::int AS waiting FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = ${'Lock'} AND ${blockerPid} = ANY(pg_blocking_pids(pid))`
          .returnsRow({ waiting: { codecId: 'pg/int4@1', nullable: false } })
          .build(),
      );
      if ((rows[0]?.waiting ?? 0) > 0) {
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    throw new Error(
      `Ningún backend quedó bloqueado por pid=${blockerPid} en ${timeoutMs} ms`,
    );
  }

  beforeAll(async () => {
    const compiled = await Test.createTestingModule({
      imports: [PrismaModule],
      providers: [OrderDao],
    }).compile();
    moduleRef = compiled;
    prisma = compiled.get(PrismaService);
    orderDao = compiled.get(OrderDao);

    const petType = await prisma.orm.public.PetType.create({
      name: 'Perro',
      slug: `perro-od-${suffix}`,
      active: true,
    });
    petTypeId = petType.id;
    const category = await prisma.orm.public.Category.create({
      name: 'Alimento',
      slug: `alimento-od-${suffix}`,
      petTypeId,
    });
    categoryId = category.id;
    const brand = await prisma.orm.public.Brand.create({
      name: 'PetChoice',
      slug: `petchoice-od-${suffix}`,
    });
    brandId = brand.id;
    const product = await prisma.orm.public.Product.create({
      name: `Croquetas ${suffix}`,
      slug: `croquetas-od-${suffix}`,
      brandId,
      categoryId,
      petTypeId,
      rating: 0,
      active: true,
    });
    productId = product.id;
  });

  afterAll(async () => {
    if (!prisma) {
      await moduleRef?.close();
      return;
    }
    for (const userId of userIds) {
      const orders = await prisma.orm.public.Order.where({ userId }).all();
      for (const order of orders) {
        await prisma.orm.public.OrderItem.where({
          orderId: order.id,
        }).deleteAll();
        await prisma.orm.public.Order.where({ id: order.id }).delete();
      }
      await prisma.orm.public.Address.where({ userId }).deleteAll();
      const cart = await prisma.orm.public.Cart.where({ userId }).first();
      if (cart) {
        await prisma.orm.public.CartItem.where({ cartId: cart.id }).deleteAll();
        await prisma.orm.public.Cart.where({ id: cart.id }).delete();
      }
    }
    for (const couponId of couponIds) {
      await prisma.orm.public.Coupon.where({ id: couponId }).delete();
    }
    for (const variantId of variantIds) {
      await prisma.orm.public.ProductVariant.where({ id: variantId }).delete();
    }
    for (const userId of userIds) {
      await prisma.orm.public.User.where({ id: userId }).delete();
    }
    if (productId) {
      await prisma.orm.public.Product.where({ id: productId }).delete();
    }
    if (categoryId) {
      await prisma.orm.public.Category.where({ id: categoryId }).delete();
    }
    if (brandId) {
      await prisma.orm.public.Brand.where({ id: brandId }).delete();
    }
    if (petTypeId) {
      await prisma.orm.public.PetType.where({ id: petTypeId }).delete();
    }
    await moduleRef?.close();
  });

  it('C4: dos checkouts simultáneos sobre la última unidad dan un created y un insufficient_stock', async () => {
    const variantId = await createVariant(1);
    const userA = await createUser();
    const userB = await createUser();
    await fillCart(userA, variantId, 1);
    await fillCart(userB, variantId, 1);

    const outcomes = await Promise.all([
      orderDao.createOrderFromCart(checkoutInput(userA)),
      orderDao.createOrderFromCart(checkoutInput(userB)),
    ]);

    const created = outcomes.filter((o) => o.status === 'created');
    const rejected = outcomes.filter((o) => o.status === 'insufficient_stock');
    expect(created).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    const loser = rejected[0];
    if (loser?.status !== 'insufficient_stock') {
      throw new Error('resultado inesperado');
    }
    expect(loser.items[0]?.sku).toMatch(new RegExp(`^SKU-${suffix}-`));
    expect(loser.items[0]?.productName).toBe(`Croquetas ${suffix}`);
    expect(loser.items[0]?.available).toBe(0);

    expect(await stockOf(variantId)).toBe(0);
    const winnerIndex = outcomes[0]?.status === 'created' ? 0 : 1;
    const loserUserId = winnerIndex === 0 ? userB : userA;
    const winnerUserId = winnerIndex === 0 ? userA : userB;
    expect(await cartItemCount(loserUserId)).toBe(1);
    expect(await cartItemCount(winnerUserId)).toBe(0);
    const orders = [
      ...(await prisma.orm.public.Order.where({ userId: userA }).all()),
      ...(await prisma.orm.public.Order.where({ userId: userB }).all()),
    ];
    expect(orders).toHaveLength(1);
  });

  it('C3: camino feliz con cupón con maxUses baja stock, suma usedCount y vacía el carrito', async () => {
    const variantId = await createVariant(5, 1500);
    const userId = await createUser();
    const couponId = await createCoupon(3, 0);
    await fillCart(userId, variantId, 2, couponId);

    const outcome = await orderDao.createOrderFromCart(checkoutInput(userId));

    expect(outcome.status).toBe('created');
    if (outcome.status !== 'created') {
      throw new Error('resultado inesperado');
    }
    expect(outcome.order.orderNumber).toMatch(/^PS-\d{4}-\d{6}$/);
    expect(outcome.order.couponId).toBe(couponId);
    expect(outcome.order.items).toHaveLength(1);
    expect(outcome.order.items[0]).toMatchObject({
      variantId,
      quantity: 2,
      unitPrice: 1500,
      lineTotal: 3000,
    });

    expect(await stockOf(variantId)).toBe(3);
    const coupon = await prisma.orm.public.Coupon.where({
      id: couponId,
    }).first();
    expect(coupon?.usedCount).toBe(1);
    expect(await cartItemCount(userId)).toBe(0);
    const cart = await prisma.orm.public.Cart.where({ userId }).first();
    expect(cart?.couponId).toBeNull();
  });

  it('cupón con un solo uso restante: dos compras concurrentes dan created e invalid_coupon con rollback de stock', async () => {
    const variantId = await createVariant(10);
    const couponId = await createCoupon(2, 1);
    const userA = await createUser();
    const userB = await createUser();
    await fillCart(userA, variantId, 1, couponId);
    await fillCart(userB, variantId, 1, couponId);

    const outcomes = await Promise.all([
      orderDao.createOrderFromCart(checkoutInput(userA)),
      orderDao.createOrderFromCart(checkoutInput(userB)),
    ]);

    expect(outcomes.filter((o) => o.status === 'created')).toHaveLength(1);
    expect(outcomes.filter((o) => o.status === 'invalid_coupon')).toHaveLength(
      1,
    );
    expect(await stockOf(variantId)).toBe(9);
    const coupon = await prisma.orm.public.Coupon.where({
      id: couponId,
    }).first();
    expect(coupon?.usedCount).toBe(2);
    const loserUserId = outcomes[0]?.status === 'created' ? userB : userA;
    expect(await cartItemCount(loserUserId)).toBe(1);
  });

  it('C5: findOrders con userId pagina en BD, ordena por id desc y cuenta el total', async () => {
    const variantId = await createVariant(10);
    const userId = await createUser();
    const createdIds: number[] = [];
    for (let i = 0; i < 3; i++) {
      await fillCart(userId, variantId, 1);
      const outcome = await orderDao.createOrderFromCart(checkoutInput(userId));
      if (outcome.status !== 'created') {
        throw new Error('resultado inesperado');
      }
      createdIds.push(outcome.order.id);
    }

    const page = await orderDao.findOrders({ userId, page: 2, limit: 2 });

    expect(page.total).toBe(3);
    expect(page.data).toHaveLength(1);
    expect(page.data[0]?.id).toBe(Math.min(...createdIds));

    const first = await orderDao.findOrders({ userId, page: 1, limit: 2 });
    expect(first.data.map((o) => o.id)).toEqual(
      [...createdIds].sort((a, b) => b - a).slice(0, 2),
    );
  });

  it(
    'C4 determinista: si el stock baja entre la lectura y el UPDATE, devuelve insufficient_stock con el available real y sin tocar lo demás',
    async () => {
      const variantA = await createVariant(5);
      const variantB = await createVariant(3);
      const userId = await createUser();
      await fillCart(userId, variantA, 1);
      const cart = await prisma.orm.public.Cart.where({ userId }).first();
      if (!cart) {
        throw new Error('carrito no creado');
      }
      await prisma.orm.public.CartItem.create({
        cartId: cart.id,
        variantId: variantB,
        quantity: 2,
      });

      // Segunda conexión: baja el stock de B y retiene el lock de fila hasta soltarla.
      const blocker = await lockVariantRow(variantB, 1);

      const checkout = orderDao.createOrderFromCart(checkoutInput(userId)).then(
        (value) => ({ ok: true as const, value }),
        (error: unknown) => ({ ok: false as const, error }),
      );
      try {
        await waitForBackendBlockedBy(blocker.pid);
      } finally {
        blocker.release();
        await Promise.allSettled([blocker.done, checkout]);
      }
      await blocker.done;
      const settled = await checkout;
      if (settled.ok === false) {
        throw settled.error;
      }
      const outcome = settled.value;

      expect(outcome.status).toBe('insufficient_stock');
      if (outcome.status !== 'insufficient_stock') {
        throw new Error('resultado inesperado');
      }
      expect(outcome.items).toHaveLength(1);
      expect(outcome.items[0]).toMatchObject({
        variantId: variantB,
        requested: 2,
        available: 1,
      });
      expect(await stockOf(variantA)).toBe(5);
      expect(await stockOf(variantB)).toBe(1);
      expect(await cartItemCount(userId)).toBe(2);
      expect(
        await prisma.orm.public.Order.where({ userId }).all(),
      ).toHaveLength(0);
    },
    LOCK_TEST_TIMEOUT_MS,
  );

  it(
    'SRV-014: waitForBackendBlockedBy ignora locks no relacionados y espera solo al bloqueador del test',
    async () => {
      const variantOther = await createVariant(10);
      const variantA = await createVariant(5);
      const variantB = await createVariant(3);
      const userId = await createUser();
      await fillCart(userId, variantA, 1);
      const cart = await prisma.orm.public.Cart.where({ userId }).first();
      if (!cart) {
        throw new Error('carrito no creado');
      }
      await prisma.orm.public.CartItem.create({
        cartId: cart.id,
        variantId: variantB,
        quantity: 2,
      });

      // 1) Bloqueo ajeno en otra fila para simular una suite paralela en la misma BD.
      const otherBlocker = await lockVariantRow(variantOther, 9);
      let otherWaiter: Promise<unknown> | undefined;
      let blocker: Awaited<ReturnType<typeof lockVariantRow>> | undefined;
      let checkout:
        | Promise<
            | {
                ok: true;
                value: Awaited<ReturnType<OrderDao['createOrderFromCart']>>;
              }
            | { ok: false; error: unknown }
          >
        | undefined;

      try {
        otherWaiter = prisma.client.transaction(async (tx) => {
          await tx.orm.public.ProductVariant.where({ id: variantOther }).update(
            {
              stock: 8,
            },
          );
        });
        // Confirmamos que efectivamente hay un backend ajeno esperando un lock.
        await waitForBackendBlockedBy(otherBlocker.pid);

        // 2) Bloqueador real del test sobre variantB.
        blocker = await lockVariantRow(variantB, 1);

        // Con solo el lock ajeno activo, waitForBackendBlockedBy(blocker.pid) NO debe dar falso positivo.
        await expect(waitForBackendBlockedBy(blocker.pid, 250)).rejects.toThrow(
          new RegExp(`bloqueado por pid=${blocker.pid}`),
        );

        // 3) Ahora lanzamos el checkout y esperamos solo al bloqueo provocado por blocker.pid.
        checkout = orderDao.createOrderFromCart(checkoutInput(userId)).then(
          (value) => ({ ok: true as const, value }),
          (error: unknown) => ({ ok: false as const, error }),
        );
        await waitForBackendBlockedBy(blocker.pid);
      } finally {
        blocker?.release();
        otherBlocker.release();
        await Promise.allSettled(
          [blocker?.done, otherBlocker.done, otherWaiter, checkout].filter(
            (p): p is Promise<unknown> => p !== undefined,
          ),
        );
      }

      if (!checkout) {
        throw new Error('checkout no fue iniciado');
      }
      const settled = await checkout;
      if (settled.ok === false) {
        throw settled.error;
      }
      expect(settled.value.status).toBe('insufficient_stock');
      expect(await stockOf(variantA)).toBe(5);
      expect(await stockOf(variantB)).toBe(1);
      expect(await cartItemCount(userId)).toBe(2);
    },
    LOCK_TEST_TIMEOUT_MS,
  );

  it(
    'SRV-015: si ningún checkout queda bloqueado, la espera vence antes del timeout de Jest con mensaje propio y libera el lock para limpieza',
    async () => {
      const variantId = await createVariant(4);
      const blocker = await lockVariantRow(variantId, 2);

      const startedAt = Date.now();
      let caughtError: unknown;
      try {
        await waitForBackendBlockedBy(blocker.pid);
      } catch (error: unknown) {
        caughtError = error;
      } finally {
        blocker.release();
        await Promise.allSettled([blocker.done]);
      }
      const elapsedMs = Date.now() - startedAt;

      expect(caughtError).toBeInstanceOf(Error);
      expect((caughtError as Error).message).toBe(
        `Ningún backend quedó bloqueado por pid=${blocker.pid} en ${LOCK_WAIT_TIMEOUT_MS} ms`,
      );
      expect(elapsedMs).toBeLessThan(5_000);

      // Verifica que el lock ya fue liberado y la limpieza (como en afterAll) no se bloquea.
      await prisma.orm.public.ProductVariant.where({ id: variantId }).update({
        stock: 3,
      });
      expect(await stockOf(variantId)).toBe(3);
    },
    LOCK_TEST_TIMEOUT_MS,
  );

  it('C6 concurrente: misma clave y mismo usuario producen un solo pedido, el mismo id y stock descontado una vez', async () => {
    const variantId = await createVariant(5);
    const userId = await createUser();
    await fillCart(userId, variantId, 1);
    const input = { ...checkoutInput(userId), idempotencyKey: `key-${suffix}` };

    const outcomes = await Promise.all([
      orderDao.createOrderFromCart(input),
      orderDao.createOrderFromCart(input),
    ]);

    expect(outcomes.map((o) => o.status).sort()).toEqual([
      'created',
      'idempotent_replay',
    ]);
    const ids = outcomes.map((o) =>
      o.status === 'created' || o.status === 'idempotent_replay'
        ? o.order.id
        : -1,
    );
    expect(ids[0]).toBe(ids[1]);
    expect(await prisma.orm.public.Order.where({ userId }).all()).toHaveLength(
      1,
    );
    expect(await stockOf(variantId)).toBe(4);
  });

  it('la misma Idempotency-Key en dos usuarios distintos crea dos pedidos independientes', async () => {
    const variantId = await createVariant(5);
    const userA = await createUser();
    const userB = await createUser();
    await fillCart(userA, variantId, 1);
    await fillCart(userB, variantId, 1);
    const key = `shared-${suffix}`;

    const outcomes = await Promise.all([
      orderDao.createOrderFromCart({
        ...checkoutInput(userA),
        idempotencyKey: key,
      }),
      orderDao.createOrderFromCart({
        ...checkoutInput(userB),
        idempotencyKey: key,
      }),
    ]);

    expect(outcomes.map((o) => o.status)).toEqual(['created', 'created']);
    const ids = outcomes.map((o) => (o.status === 'created' ? o.order.id : -1));
    expect(ids[0]).not.toBe(ids[1]);
    expect(await stockOf(variantId)).toBe(3);
  });

  it('el mismo usuario sin clave con dos envíos concurrentes crea un solo pedido', async () => {
    const variantId = await createVariant(5);
    const userId = await createUser();
    await fillCart(userId, variantId, 1);

    const outcomes = await Promise.all([
      orderDao.createOrderFromCart(checkoutInput(userId)),
      orderDao.createOrderFromCart(checkoutInput(userId)),
    ]);

    expect(outcomes.map((o) => o.status).sort()).toEqual([
      'created',
      'empty_cart',
    ]);
    expect(await prisma.orm.public.Order.where({ userId }).all()).toHaveLength(
      1,
    );
    expect(await stockOf(variantId)).toBe(4);
  });
});

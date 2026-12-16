import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/core/prisma/prisma.service';
import { TokenService } from '../src/modules/auth/domain/token.service';
import { CartDao } from '../src/modules/cart/dao/cart.dao';
import type { CartOwner } from '../src/modules/cart/interfaces/cart-owner.interface';
import type {
  AddCartItemOutcome,
  CartItemRecord,
  CartRecord,
  CartVariantRecord,
  CouponRecord,
} from '../src/modules/cart/interfaces/cart-records.interface';

function createInMemoryCartDao(
  variants: CartVariantRecord[],
  coupons: CouponRecord[] = [],
) {
  let nextCartId = 1;
  let nextItemId = 1;
  const variantById = new Map(variants.map((v) => [v.id, v]));
  const couponByCode = new Map(coupons.map((c) => [c.code, c]));
  const couponById = new Map(coupons.map((c) => [c.id, c]));
  const carts = new Map<
    number,
    {
      id: number;
      userId: number | null;
      sessionId: string | null;
      couponId: number | null;
    }
  >();
  const items = new Map<
    number,
    { id: number; cartId: number; variantId: number; quantity: number }
  >();

  function hydrateCart(cart: {
    id: number;
    userId: number | null;
    sessionId: string | null;
    couponId: number | null;
  }): CartRecord {
    const cartItems: CartItemRecord[] = [];
    for (const item of items.values()) {
      if (item.cartId !== cart.id) continue;
      const variant = variantById.get(item.variantId);
      if (!variant) continue;
      cartItems.push({ ...item, variant });
    }
    cartItems.sort((a, b) => a.id - b.id);
    return {
      id: cart.id,
      userId: cart.userId,
      sessionId: cart.sessionId,
      coupon:
        cart.couponId !== null ? (couponById.get(cart.couponId) ?? null) : null,
      items: cartItems,
    };
  }

  function findRawCart(owner: CartOwner) {
    for (const cart of carts.values()) {
      if (owner.type === 'user' && cart.userId === owner.userId) return cart;
      if (owner.type === 'guest' && cart.sessionId === owner.sessionId)
        return cart;
    }
    return null;
  }

  return {
    findCartByOwner: jest.fn(async (owner: CartOwner) => {
      const found = findRawCart(owner);
      return found ? hydrateCart(found) : null;
    }),
    getOrCreateCart: jest.fn(async (owner: CartOwner) => {
      const existing = findRawCart(owner);
      if (existing) return hydrateCart(existing);
      const created = {
        id: nextCartId++,
        userId: owner.type === 'user' ? owner.userId : null,
        sessionId: owner.type === 'guest' ? owner.sessionId : null,
        couponId: null,
      };
      carts.set(created.id, created);
      return hydrateCart(created);
    }),
    findVariantById: jest.fn(async (variantId: number) => {
      return variantById.get(variantId) ?? null;
    }),
    findCartItemById: jest.fn(async (itemId: number) => {
      const item = items.get(itemId);
      if (!item) return null;
      const variant = variantById.get(item.variantId);
      if (!variant) return null;
      return { ...item, variant };
    }),
    addItemQuantity: jest.fn(
      async (
        cartId: number,
        variantId: number,
        deltaQuantity: number,
      ): Promise<AddCartItemOutcome> => {
        const variant = variantById.get(variantId);
        if (!variant || !variant.productActive) {
          return { status: 'not_found' };
        }
        let existing:
          | { id: number; cartId: number; variantId: number; quantity: number }
          | undefined;
        for (const item of items.values()) {
          if (item.cartId === cartId && item.variantId === variantId) {
            existing = item;
            break;
          }
        }
        const nextQuantity = (existing?.quantity ?? 0) + deltaQuantity;
        if (nextQuantity > variant.stock) {
          return {
            status: 'stock_exceeded',
            requested: nextQuantity,
            available: variant.stock,
          };
        }
        if (existing) {
          existing.quantity = nextQuantity;
          return { status: 'ok' };
        }
        const created = {
          id: nextItemId++,
          cartId,
          variantId,
          quantity: nextQuantity,
        };
        items.set(created.id, created);
        return { status: 'ok' };
      },
    ),
    updateCartItemQuantity: jest.fn(
      async (itemId: number, quantity: number) => {
        const item = items.get(itemId);
        if (item) {
          item.quantity = quantity;
        }
      },
    ),
    deleteCartItem: jest.fn(async (itemId: number) => {
      items.delete(itemId);
    }),
    findCouponByCode: jest.fn(async (code: string) => {
      return couponByCode.get(code) ?? null;
    }),
    setCartCoupon: jest.fn(async (cartId: number, couponId: number | null) => {
      const cart = carts.get(cartId);
      if (cart) {
        cart.couponId = couponId;
      }
    }),
  };
}

describe('Cart (/api/v1/cart) (e2e)', () => {
  let app: INestApplication;
  const tokenService = new TokenService('test-e2e-cart-jwt-secret-32-chars!!');

  beforeEach(async () => {
    const dao = createInMemoryCartDao(
      [
        {
          id: 10,
          productId: 1,
          productName: 'Snack Perro',
          productSlug: 'snack-perro',
          productActive: true,
          presentation: '250 g',
          sku: 'SNK-250',
          price: 1999,
          stock: 5,
          imageUrl: null,
        },
        {
          id: 11,
          productId: 2,
          productName: 'Croquetas Premium',
          productSlug: 'croquetas-premium',
          productActive: true,
          presentation: '5 kg',
          sku: 'CRQ-5KG',
          price: 4999,
          stock: 5,
          imageUrl: 'https://cdn.petshop.local/crq.jpg',
        },
        {
          id: 12,
          productId: 3,
          productName: 'Producto Inactivo',
          productSlug: 'producto-inactivo',
          productActive: false,
          presentation: '1 kg',
          sku: 'INA-1KG',
          price: 1000,
          stock: 10,
          imageUrl: null,
        },
      ],
      [
        {
          id: 1,
          code: 'BIENVENIDA10',
          type: 'percent',
          value: 10,
          minPurchase: 5000,
          maxUses: 10,
          usedCount: 0,
          active: true,
          startsAt: new Date(Date.now() - 60_000),
          expiresAt: new Date(Date.now() + 86_400_000),
        },
        {
          id: 2,
          code: 'VENCIDO',
          type: 'fixed',
          value: 500,
          minPurchase: 0,
          maxUses: null,
          usedCount: 0,
          active: true,
          startsAt: new Date(Date.now() - 86_400_000 * 2),
          expiresAt: new Date(Date.now() - 10_000),
        },
      ],
    );

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({ onModuleDestroy: jest.fn() })
      .overrideProvider(TokenService)
      .useValue(tokenService)
      .overrideProvider(CartDao)
      .useValue(dao)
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

  it('C1, C2, C3, C4, C5, C7: flujo completo de invitado con envío 0/499, suma de cantidades, límite de stock 422 en POST y PATCH, y eliminación con quantity=0', async () => {
    // C5: carrito vacío -> envío 0 y genera sessionId válido
    const emptyRes = await request(app.getHttpServer())
      .get('/api/v1/cart')
      .expect(200);

    expect(emptyRes.body.items).toEqual([]);
    expect(emptyRes.body.shipping).toBe(0);
    expect(emptyRes.body.total).toBe(0);
    const sessionId = emptyRes.body.sessionId as string;
    expect(sessionId).toMatch(/^cs_[a-f0-9]{32}$/);

    // C4: subtotal 4999 -> envío 499, total 5498
    const add4999 = await request(app.getHttpServer())
      .post('/api/v1/cart/items')
      .set('X-Cart-Session', sessionId)
      .send({ variantId: 11, quantity: 1 })
      .expect(201);

    expect(add4999.body.subtotal).toBe(4999);
    expect(add4999.body.shipping).toBe(499);
    expect(add4999.body.total).toBe(5498);

    // C1 + C3: agregar 2 unidades más de la misma variante (1 + 2 = 3) -> subtotal 14997 >= 5000 -> envío 0
    const addMore = await request(app.getHttpServer())
      .post('/api/v1/cart/items')
      .set('X-Cart-Session', sessionId)
      .send({ variantId: 11, quantity: 2 })
      .expect(201);

    expect(addMore.body.items).toHaveLength(1);
    expect(addMore.body.items[0].quantity).toBe(3);
    expect(addMore.body.shipping).toBe(0);
    expect(addMore.body.total).toBe(14997);

    // C2 (POST): stock 5, pedir 3 más (total 6) -> 422 con errors.quantity
    const postOverStock = await request(app.getHttpServer())
      .post('/api/v1/cart/items')
      .set('X-Cart-Session', sessionId)
      .send({ variantId: 11, quantity: 3 })
      .expect(422);
    expect(postOverStock.body.errors.quantity).toBeDefined();

    // C2 (PATCH): stock 5, actualizar a 6 -> 422 con errors.quantity
    const itemId = addMore.body.items[0].id as number;
    const patchOverStock = await request(app.getHttpServer())
      .patch(`/api/v1/cart/items/${itemId}`)
      .set('X-Cart-Session', sessionId)
      .send({ quantity: 6 })
      .expect(422);
    expect(patchOverStock.body.errors.quantity).toBeDefined();

    // Variante de producto inactivo -> 404
    await request(app.getHttpServer())
      .post('/api/v1/cart/items')
      .set('X-Cart-Session', sessionId)
      .send({ variantId: 12, quantity: 1 })
      .expect(404);

    // C7: PATCH quantity=0 elimina la línea
    const cleared = await request(app.getHttpServer())
      .patch(`/api/v1/cart/items/${itemId}`)
      .set('X-Cart-Session', sessionId)
      .send({ quantity: 0 })
      .expect(200);

    expect(cleared.body.items).toEqual([]);
    expect(cleared.body.shipping).toBe(0);
    expect(cleared.body.total).toBe(0);
  });

  it('C6 y Seguridad: 401 sin sesión en PATCH/DELETE, 401 con Bearer o X-Cart-Session inválidos, y 404 al operar ítems ajenos (usuarios e invitados)', async () => {
    // 401 con Bearer inválido
    await request(app.getHttpServer())
      .get('/api/v1/cart')
      .set('Authorization', 'Bearer token.invalido')
      .expect(401);

    // 401 con X-Cart-Session malformado (previene session fixation / "undefined")
    await request(app.getHttpServer())
      .get('/api/v1/cart')
      .set('X-Cart-Session', 'undefined')
      .expect(401);

    // 401 en PATCH/DELETE sin usuario ni sesión
    await request(app.getHttpServer())
      .patch('/api/v1/cart/items/1')
      .send({ quantity: 2 })
      .expect(401);
    await request(app.getHttpServer())
      .delete('/api/v1/cart/items/1')
      .expect(401);

    // Aislamiento entre dos usuarios autenticados
    const tokenUser1 = tokenService.signAccessToken({ sub: 1, permVersion: 1 });
    const tokenUser2 = tokenService.signAccessToken({ sub: 2, permVersion: 1 });

    const created = await request(app.getHttpServer())
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${tokenUser1}`)
      .send({ variantId: 10, quantity: 1 })
      .expect(201);

    const itemId = created.body.items[0].id as number;

    await request(app.getHttpServer())
      .patch(`/api/v1/cart/items/${itemId}`)
      .set('Authorization', `Bearer ${tokenUser2}`)
      .send({ quantity: 2 })
      .expect(404);

    await request(app.getHttpServer())
      .delete(`/api/v1/cart/items/${itemId}`)
      .set('Authorization', `Bearer ${tokenUser2}`)
      .expect(404);

    // Aislamiento entre dos sesiones de invitado
    const guest1Cart = await request(app.getHttpServer())
      .post('/api/v1/cart/items')
      .send({ variantId: 10, quantity: 1 })
      .expect(201);
    const guest2Cart = await request(app.getHttpServer())
      .get('/api/v1/cart')
      .expect(200);

    const guest1ItemId = guest1Cart.body.items[0].id as number;
    const guest2Session = guest2Cart.body.sessionId as string;

    await request(app.getHttpServer())
      .patch(`/api/v1/cart/items/${guest1ItemId}`)
      .set('X-Cart-Session', guest2Session)
      .send({ quantity: 2 })
      .expect(404);

    await request(app.getHttpServer())
      .delete(`/api/v1/cart/items/${guest1ItemId}`)
      .set('X-Cart-Session', guest2Session)
      .expect(404);

    // Usuario 1 elimina su propio ítem -> 200
    const removed = await request(app.getHttpServer())
      .delete(`/api/v1/cart/items/${itemId}`)
      .set('Authorization', `Bearer ${tokenUser1}`)
      .expect(200);

    expect(removed.body.items).toEqual([]);
  });

  it('SRV-007: POST/DELETE /api/v1/cart/coupon aplica cupón vigente, rechaza vencido y bajo mínimo (422), exige sesión (401) y quita cupón', async () => {
    // Sin sesión -> 401
    await request(app.getHttpServer())
      .post('/api/v1/cart/coupon')
      .send({ code: 'BIENVENIDA10' })
      .expect(401);
    await request(app.getHttpServer())
      .delete('/api/v1/cart/coupon')
      .expect(401);

    // Crear carrito invitado con subtotal 4999 (< minPurchase 5000)
    const cartRes = await request(app.getHttpServer())
      .post('/api/v1/cart/items')
      .send({ variantId: 11, quantity: 1 })
      .expect(201);
    const sessionId = cartRes.body.sessionId as string;

    // C3: subtotal 4999 < 5000 -> 422 con errors.code
    const underMin = await request(app.getHttpServer())
      .post('/api/v1/cart/coupon')
      .set('X-Cart-Session', sessionId)
      .send({ code: 'bienvenida10' })
      .expect(422);
    expect(underMin.body.errors.code[0]).toMatch(/mínimo/i);

    // C2: cupón inexistente -> 422 con errors.code
    const nonexistent = await request(app.getHttpServer())
      .post('/api/v1/cart/coupon')
      .set('X-Cart-Session', sessionId)
      .send({ code: 'NOEXISTE' })
      .expect(422);
    expect(nonexistent.body.errors.code[0]).toMatch(/no existe/i);

    // C2: cupón vencido -> 422 con errors.code
    const expired = await request(app.getHttpServer())
      .post('/api/v1/cart/coupon')
      .set('X-Cart-Session', sessionId)
      .send({ code: 'VENCIDO' })
      .expect(422);
    expect(expired.body.errors.code[0]).toMatch(/vencido/i);

    // Subir subtotal a 9998 (>= 5000) y aplicar BIENVENIDA10 (case-insensitive)
    await request(app.getHttpServer())
      .post('/api/v1/cart/items')
      .set('X-Cart-Session', sessionId)
      .send({ variantId: 11, quantity: 1 })
      .expect(201);

    const applied = await request(app.getHttpServer())
      .post('/api/v1/cart/coupon')
      .set('X-Cart-Session', sessionId)
      .send({ code: ' bienvenida10 ' })
      .expect(200);

    expect(applied.body.subtotal).toBe(9998);
    expect(applied.body.discount).toBe(1000); // round(9998 * 0.10) = 1000
    expect(applied.body.shipping).toBe(0);
    expect(applied.body.total).toBe(8998);
    expect(applied.body.coupon.code).toBe('BIENVENIDA10');

    // C5: bajar cantidad a 1 (subtotal 4999 < 5000) -> desasocia cupón y cobra envío 499
    const itemId = applied.body.items[0].id as number;
    const lowered = await request(app.getHttpServer())
      .patch(`/api/v1/cart/items/${itemId}`)
      .set('X-Cart-Session', sessionId)
      .send({ quantity: 1 })
      .expect(200);

    expect(lowered.body.coupon).toBeNull();
    expect(lowered.body.discount).toBe(0);
    expect(lowered.body.shipping).toBe(499);
    expect(lowered.body.total).toBe(5498);

    // Volver a subir cantidad y aplicar cupón para probar C4 (quitar + idempotencia)
    await request(app.getHttpServer())
      .patch(`/api/v1/cart/items/${itemId}`)
      .set('X-Cart-Session', sessionId)
      .send({ quantity: 2 })
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/cart/coupon')
      .set('X-Cart-Session', sessionId)
      .send({ code: 'BIENVENIDA10' })
      .expect(200);

    // C4: quitar cupón -> 200, discount=0, coupon=null
    const removedCoupon = await request(app.getHttpServer())
      .delete('/api/v1/cart/coupon')
      .set('X-Cart-Session', sessionId)
      .expect(200);

    expect(removedCoupon.body.coupon).toBeNull();
    expect(removedCoupon.body.discount).toBe(0);
    expect(removedCoupon.body.total).toBe(9998);

    // C4: DELETE idempotente sin cupón aplicado -> 200
    const removedAgain = await request(app.getHttpServer())
      .delete('/api/v1/cart/coupon')
      .set('X-Cart-Session', sessionId)
      .expect(200);

    expect(removedAgain.body.coupon).toBeNull();
    expect(removedAgain.body.discount).toBe(0);
  });
});

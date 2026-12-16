import {
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { CartService } from './cart.service';
import { CartDao } from './dao/cart.dao';
import type { CartOwner } from './interfaces/cart-owner.interface';
import type {
  CartRecord,
  CartVariantRecord,
  CouponRecord,
} from './interfaces/cart-records.interface';

function makeVariant(
  overrides?: Partial<CartVariantRecord>,
): CartVariantRecord {
  return {
    id: 25,
    productId: 100,
    productName: 'Croquetas Perro Adulto',
    productSlug: 'croquetas-perro-adulto-3kg',
    productActive: true,
    presentation: '3 kg',
    sku: 'DOG-CROQ-3KG',
    price: 2000,
    stock: 5,
    imageUrl: 'https://cdn.petshop.local/croquetas.jpg',
    ...overrides,
  };
}

function makeCart(overrides?: Partial<CartRecord>): CartRecord {
  return {
    id: 1,
    userId: 10,
    sessionId: null,
    coupon: null,
    items: [],
    ...overrides,
  };
}

describe('CartService', () => {
  let service: CartService;
  let dao: jest.Mocked<CartDao>;
  const userOwner: CartOwner = { type: 'user', userId: 10 };

  beforeEach(() => {
    dao = {
      findCartByOwner: jest.fn(),
      getOrCreateCart: jest.fn(),
      findVariantById: jest.fn(),
      findCartItemById: jest.fn(),
      addItemQuantity: jest.fn(),
      updateCartItemQuantity: jest.fn(),
      deleteCartItem: jest.fn(),
      findCouponByCode: jest.fn(),
      setCartCoupon: jest.fn(),
      mergeGuestCartToUser: jest.fn(),
    } as unknown as jest.Mocked<CartDao>;

    service = new CartService(dao);
  });

  it('C5: devuelve carrito vacío con envío 0 y total 0', async () => {
    dao.getOrCreateCart.mockResolvedValueOnce(makeCart({ items: [] }));

    const res = await service.getCart(userOwner);

    expect(res.items).toEqual([]);
    expect(res.itemCount).toBe(0);
    expect(res.subtotal).toBe(0);
    expect(res.shipping).toBe(0);
    expect(res.total).toBe(0);
    expect(res.coupon).toBeNull();
  });

  it('C1: delega incremento atómico cuando se agrega una variante ya presente (1 + 2 = 3)', async () => {
    const variant = makeVariant({ id: 25, price: 2000, stock: 5 });
    const existingCart = makeCart({
      items: [{ id: 7, cartId: 1, variantId: 25, quantity: 1, variant }],
    });
    const updatedCart = makeCart({
      items: [{ id: 7, cartId: 1, variantId: 25, quantity: 3, variant }],
    });

    dao.getOrCreateCart.mockResolvedValueOnce(existingCart);
    dao.addItemQuantity.mockResolvedValueOnce({ status: 'ok' });
    dao.findCartByOwner.mockResolvedValueOnce(updatedCart);

    const res = await service.addItem(userOwner, {
      variantId: 25,
      quantity: 2,
    });

    expect(dao.addItemQuantity).toHaveBeenCalledWith(1, 25, 2);
    expect(res.items).toHaveLength(1);
    expect(res.items[0].quantity).toBe(3);
    expect(res.items[0].lineTotal).toBe(6000);
    expect(res.shipping).toBe(0);
    expect(res.total).toBe(6000);
  });

  it('C2: responde 422 con errors.quantity en addItem y updateItem cuando se supera el stock', async () => {
    dao.getOrCreateCart.mockResolvedValueOnce(makeCart({ items: [] }));
    dao.addItemQuantity.mockResolvedValueOnce({
      status: 'stock_exceeded',
      requested: 6,
      available: 5,
    });

    try {
      await service.addItem(userOwner, { variantId: 25, quantity: 6 });
      fail('Debe lanzar UnprocessableEntityException');
    } catch (err) {
      expect(err).toBeInstanceOf(UnprocessableEntityException);
      const body = (err as UnprocessableEntityException).getResponse() as {
        statusCode: number;
        errors: Record<string, string[]>;
      };
      expect(body.statusCode).toBe(422);
      expect(body.errors.quantity).toBeDefined();
    }

    const variant = makeVariant({ id: 25, stock: 5 });
    dao.findCartByOwner.mockResolvedValueOnce(
      makeCart({
        id: 1,
        items: [{ id: 7, cartId: 1, variantId: 25, quantity: 2, variant }],
      }),
    );
    dao.findCartItemById.mockResolvedValueOnce({
      id: 7,
      cartId: 1,
      variantId: 25,
      quantity: 2,
      variant,
    });

    try {
      await service.updateItem(userOwner, 7, { quantity: 6 });
      fail('Debe lanzar UnprocessableEntityException');
    } catch (err) {
      expect(err).toBeInstanceOf(UnprocessableEntityException);
      const body = (err as UnprocessableEntityException).getResponse() as {
        statusCode: number;
        errors: Record<string, string[]>;
      };
      expect(body.statusCode).toBe(422);
      expect(body.errors.quantity).toBeDefined();
    }
  });

  it('C6: responde 404 cuando se intenta modificar o eliminar un ítem de otro usuario', async () => {
    const variant = makeVariant();
    dao.findCartByOwner.mockResolvedValueOnce(makeCart({ id: 1, userId: 10 }));
    dao.findCartItemById.mockResolvedValueOnce({
      id: 99,
      cartId: 2,
      variantId: 25,
      quantity: 1,
      variant,
    });

    await expect(
      service.updateItem(userOwner, 99, { quantity: 2 }),
    ).rejects.toThrow(NotFoundException);

    dao.findCartByOwner.mockResolvedValueOnce(makeCart({ id: 1, userId: 10 }));
    dao.findCartItemById.mockResolvedValueOnce({
      id: 99,
      cartId: 2,
      variantId: 25,
      quantity: 1,
      variant,
    });

    await expect(service.removeItem(userOwner, 99)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('C7: actualizar cantidad a 0 elimina la línea y recalcula envío a 0', async () => {
    const variant = makeVariant();
    dao.findCartByOwner
      .mockResolvedValueOnce(
        makeCart({
          id: 1,
          items: [{ id: 7, cartId: 1, variantId: 25, quantity: 2, variant }],
        }),
      )
      .mockResolvedValueOnce(makeCart({ id: 1, items: [] }));
    dao.findCartItemById.mockResolvedValueOnce({
      id: 7,
      cartId: 1,
      variantId: 25,
      quantity: 2,
      variant,
    });

    const res = await service.updateItem(userOwner, 7, { quantity: 0 });

    expect(dao.deleteCartItem).toHaveBeenCalledWith(7);
    expect(res.items).toEqual([]);
    expect(res.shipping).toBe(0);
    expect(res.total).toBe(0);
  });

  it('SRV-007 C1-C5: aplica cupón válido, rechaza vencido y bajo mínimo con 422 (errors.code), quita cupón y limpia si baja del mínimo', async () => {
    const variant = makeVariant({ id: 25, price: 3000, stock: 5 });
    const activeCoupon: CouponRecord = {
      id: 1,
      code: 'BIENVENIDA10',
      type: 'percent',
      value: 10,
      minPurchase: 5000,
      maxUses: 10,
      usedCount: 1,
      active: true,
      startsAt: new Date(Date.now() - 60_000),
      expiresAt: new Date(Date.now() + 86_400_000),
    };

    // C1: aplicar cupón válido (subtotal 6000 -> 10% = 600 -> total 5400, envío 0)
    dao.findCouponByCode.mockResolvedValueOnce(activeCoupon);
    dao.findCartByOwner
      .mockResolvedValueOnce(
        makeCart({
          items: [{ id: 7, cartId: 1, variantId: 25, quantity: 2, variant }],
        }),
      )
      .mockResolvedValueOnce(
        makeCart({
          coupon: activeCoupon,
          items: [{ id: 7, cartId: 1, variantId: 25, quantity: 2, variant }],
        }),
      );

    const applied = await service.applyCoupon(userOwner, {
      code: 'BIENVENIDA10',
    });
    expect(dao.setCartCoupon).toHaveBeenCalledWith(1, 1);
    expect(applied.discount).toBe(600);
    expect(applied.total).toBe(5400);
    expect(applied.coupon?.code).toBe('BIENVENIDA10');

    // C2: cupón inexistente -> 422 sin crear carrito
    dao.findCouponByCode.mockResolvedValueOnce(null);
    await expect(
      service.applyCoupon(userOwner, { code: 'NOEXISTE' }),
    ).rejects.toThrow(UnprocessableEntityException);
    expect(dao.getOrCreateCart).not.toHaveBeenCalled();

    // C2: cupón válido sin carrito previo -> 422 sin crear carrito huérfano
    dao.findCouponByCode.mockResolvedValueOnce(activeCoupon);
    dao.findCartByOwner.mockResolvedValueOnce(null);
    await expect(
      service.applyCoupon(userOwner, { code: 'BIENVENIDA10' }),
    ).rejects.toThrow(UnprocessableEntityException);
    expect(dao.getOrCreateCart).not.toHaveBeenCalled();

    // C2: cupón vencido -> 422 con errors.code
    dao.findCouponByCode.mockResolvedValueOnce({
      ...activeCoupon,
      expiresAt: new Date(Date.now() - 10_000),
    });
    dao.findCartByOwner.mockResolvedValueOnce(
      makeCart({
        items: [{ id: 7, cartId: 1, variantId: 25, quantity: 2, variant }],
      }),
    );

    try {
      await service.applyCoupon(userOwner, { code: 'BIENVENIDA10' });
      fail('Debe lanzar 422');
    } catch (err) {
      const body = (err as UnprocessableEntityException).getResponse() as {
        statusCode: number;
        errors: Record<string, string[]>;
      };
      expect(body.statusCode).toBe(422);
      expect(body.errors.code[0]).toMatch(/vencido/i);
    }

    // C3: subtotal bajo mínimo (3000 < 5000) -> 422 con errors.code
    dao.findCouponByCode.mockResolvedValueOnce(activeCoupon);
    dao.findCartByOwner.mockResolvedValueOnce(
      makeCart({
        items: [{ id: 7, cartId: 1, variantId: 25, quantity: 1, variant }],
      }),
    );

    await expect(
      service.applyCoupon(userOwner, { code: 'BIENVENIDA10' }),
    ).rejects.toThrow(UnprocessableEntityException);

    // C4: quitar cupón (y luego idempotente sin cupón)
    dao.getOrCreateCart.mockResolvedValueOnce(
      makeCart({
        coupon: activeCoupon,
        items: [{ id: 7, cartId: 1, variantId: 25, quantity: 2, variant }],
      }),
    );
    dao.findCartByOwner.mockResolvedValueOnce(
      makeCart({
        coupon: null,
        items: [{ id: 7, cartId: 1, variantId: 25, quantity: 2, variant }],
      }),
    );
    const removed = await service.removeCoupon(userOwner);
    expect(dao.setCartCoupon).toHaveBeenCalledWith(1, null);
    expect(removed.coupon).toBeNull();
    expect(removed.discount).toBe(0);

    dao.setCartCoupon.mockClear();
    dao.getOrCreateCart.mockResolvedValueOnce(
      makeCart({
        coupon: null,
        items: [{ id: 7, cartId: 1, variantId: 25, quantity: 2, variant }],
      }),
    );
    dao.findCartByOwner.mockResolvedValueOnce(
      makeCart({
        coupon: null,
        items: [{ id: 7, cartId: 1, variantId: 25, quantity: 2, variant }],
      }),
    );
    const idempotentRemove = await service.removeCoupon(userOwner);
    expect(dao.setCartCoupon).not.toHaveBeenCalled();
    expect(idempotentRemove.coupon).toBeNull();

    // C5: al bajar cantidad de 2 a 1 (subtotal 3000 < 5000), desasocia cupón automáticamente
    dao.findCartByOwner
      .mockResolvedValueOnce(
        makeCart({
          coupon: activeCoupon,
          items: [{ id: 7, cartId: 1, variantId: 25, quantity: 2, variant }],
        }),
      )
      .mockResolvedValueOnce(
        makeCart({
          coupon: activeCoupon,
          items: [{ id: 7, cartId: 1, variantId: 25, quantity: 1, variant }],
        }),
      );
    dao.findCartItemById.mockResolvedValueOnce({
      id: 7,
      cartId: 1,
      variantId: 25,
      quantity: 2,
      variant,
    });
    const lowered = await service.updateItem(userOwner, 7, { quantity: 1 });
    expect(lowered.coupon).toBeNull();
    expect(lowered.discount).toBe(0);
    expect(lowered.shipping).toBe(499);
    expect(lowered.total).toBe(3499);

    // C5: al eliminar el ítem con removeItem (carrito queda vacío), desasocia cupón automáticamente
    dao.setCartCoupon.mockClear();
    dao.findCartByOwner
      .mockResolvedValueOnce(
        makeCart({
          coupon: activeCoupon,
          items: [{ id: 7, cartId: 1, variantId: 25, quantity: 2, variant }],
        }),
      )
      .mockResolvedValueOnce(
        makeCart({
          coupon: activeCoupon,
          items: [],
        }),
      );
    dao.findCartItemById.mockResolvedValueOnce({
      id: 7,
      cartId: 1,
      variantId: 25,
      quantity: 2,
      variant,
    });
    const emptied = await service.removeItem(userOwner, 7);
    expect(dao.setCartCoupon).toHaveBeenCalledWith(1, null);
    expect(emptied.coupon).toBeNull();
    expect(emptied.discount).toBe(0);
    expect(emptied.total).toBe(0);
  });

  it('SRV-008: mergeGuestCartIntoUserCart ignora sessionId inválido, delega sesión válida y limpia cupón inválido', async () => {
    await service.mergeGuestCartIntoUserCart('invalid-session', 10);
    expect(dao.mergeGuestCartToUser).toHaveBeenCalledTimes(0);

    const validSession = 'cs_0123456789abcdef0123456789abcdef';
    const expiredCoupon: CouponRecord = {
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
    };

    dao.mergeGuestCartToUser.mockResolvedValueOnce(true);
    dao.findCartByOwner.mockResolvedValueOnce(
      makeCart({
        id: 5,
        userId: 10,
        coupon: expiredCoupon,
        items: [
          {
            id: 9,
            cartId: 5,
            variantId: 25,
            quantity: 2,
            variant: makeVariant(),
          },
        ],
      }),
    );

    await service.mergeGuestCartIntoUserCart(validSession, 10);
    expect(dao.mergeGuestCartToUser).toHaveBeenCalledWith(validSession, 10);
    expect(dao.setCartCoupon).toHaveBeenCalledWith(5, null);
  });
});

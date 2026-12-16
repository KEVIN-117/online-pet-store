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
});

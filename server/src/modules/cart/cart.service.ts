import {
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { CartDao } from './dao/cart.dao';
import type { AddCartItemDto } from './dto/add-cart-item.dto';
import type { UpdateCartItemDto } from './dto/update-cart-item.dto';
import type { CartOwner } from './interfaces/cart-owner.interface';
import type { CartResponse } from './interfaces/cart-responses.interface';
import { mapCartToResponse } from './mappers/cart.mapper';

@Injectable()
export class CartService {
  constructor(private readonly cartDao: CartDao) {}

  async getCart(owner: CartOwner): Promise<CartResponse> {
    const cart = await this.cartDao.getOrCreateCart(owner);
    return mapCartToResponse(cart);
  }

  async addItem(owner: CartOwner, dto: AddCartItemDto): Promise<CartResponse> {
    const variant = await this.cartDao.findVariantById(dto.variantId);
    if (!variant || !variant.productActive) {
      throw new NotFoundException('La variante solicitada no existe.');
    }

    const cart = await this.cartDao.getOrCreateCart(owner);
    const existingItem = cart.items.find(
      (item) => item.variantId === dto.variantId,
    );
    const nextQuantity = (existingItem?.quantity ?? 0) + dto.quantity;

    this.assertStockAvailable(nextQuantity, variant.stock);

    await this.cartDao.upsertCartItemQuantity(
      cart.id,
      dto.variantId,
      nextQuantity,
    );

    const updated = await this.cartDao.findCartByOwner(owner);
    return mapCartToResponse(updated ?? cart);
  }

  async updateItem(
    owner: CartOwner,
    itemId: number,
    dto: UpdateCartItemDto,
  ): Promise<CartResponse> {
    const cart = await this.cartDao.findCartByOwner(owner);
    if (!cart) {
      throw new NotFoundException('El ítem del carrito no existe.');
    }

    const item = await this.cartDao.findCartItemById(itemId);
    if (!item || item.cartId !== cart.id) {
      throw new NotFoundException('El ítem del carrito no existe.');
    }

    if (dto.quantity === 0) {
      await this.cartDao.deleteCartItem(item.id);
    } else {
      if (!item.variant.productActive) {
        throw new NotFoundException('La variante solicitada no existe.');
      }
      this.assertStockAvailable(dto.quantity, item.variant.stock);
      await this.cartDao.updateCartItemQuantity(item.id, dto.quantity);
    }

    const updated = await this.cartDao.findCartByOwner(owner);
    return mapCartToResponse(updated ?? { ...cart, items: [] });
  }

  async removeItem(owner: CartOwner, itemId: number): Promise<CartResponse> {
    const cart = await this.cartDao.findCartByOwner(owner);
    if (!cart) {
      throw new NotFoundException('El ítem del carrito no existe.');
    }

    const item = await this.cartDao.findCartItemById(itemId);
    if (!item || item.cartId !== cart.id) {
      throw new NotFoundException('El ítem del carrito no existe.');
    }

    await this.cartDao.deleteCartItem(item.id);

    const updated = await this.cartDao.findCartByOwner(owner);
    return mapCartToResponse(updated ?? { ...cart, items: [] });
  }

  private assertStockAvailable(requested: number, available: number): void {
    if (requested > available) {
      throw new UnprocessableEntityException({
        statusCode: 422,
        message: 'Validation failed',
        errors: {
          quantity: [
            `La cantidad solicitada (${requested}) supera el stock disponible (${available}).`,
          ],
        },
      });
    }
  }
}

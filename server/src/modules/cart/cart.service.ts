import {
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { CartDao } from './dao/cart.dao';
import {
  isValidCartSessionId,
  validateCouponForCart,
} from './domain/cart.domain';
import type { AddCartItemDto } from './dto/add-cart-item.dto';
import type { ApplyCouponDto } from './dto/apply-coupon.dto';
import type { UpdateCartItemDto } from './dto/update-cart-item.dto';
import type { CartOwner } from './interfaces/cart-owner.interface';
import type { CartRecord } from './interfaces/cart-records.interface';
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
    const cart = await this.cartDao.getOrCreateCart(owner);
    const outcome = await this.cartDao.addItemQuantity(
      cart.id,
      dto.variantId,
      dto.quantity,
    );

    if (outcome.status === 'not_found') {
      throw new NotFoundException('La variante solicitada no existe.');
    }

    if (outcome.status === 'stock_exceeded') {
      this.throwStockExceeded(outcome.requested, outcome.available);
    }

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
      if (dto.quantity > item.variant.stock) {
        this.throwStockExceeded(dto.quantity, item.variant.stock);
      }
      await this.cartDao.updateCartItemQuantity(item.id, dto.quantity);
    }

    const updated = await this.cartDao.findCartByOwner(owner);
    const synced = await this.clearInvalidCouponIfNeeded(
      updated ?? { ...cart, items: [] },
    );
    return mapCartToResponse(synced);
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
    const synced = await this.clearInvalidCouponIfNeeded(
      updated ?? { ...cart, items: [] },
    );
    return mapCartToResponse(synced);
  }

  async applyCoupon(
    owner: CartOwner,
    dto: ApplyCouponDto,
  ): Promise<CartResponse> {
    const coupon = await this.cartDao.findCouponByCode(dto.code);

    if (!coupon) {
      this.throwInvalidCoupon('El cupón ingresado no existe.');
    }

    const cart = await this.cartDao.findCartByOwner(owner);
    const subtotal = cart
      ? cart.items.reduce(
          (sum, item) => sum + item.variant.price * item.quantity,
          0,
        )
      : 0;

    const validationError = validateCouponForCart(coupon, subtotal);
    if (validationError || !cart) {
      this.throwInvalidCoupon(
        validationError ?? 'No se puede aplicar un cupón a un carrito vacío.',
      );
    }

    await this.cartDao.setCartCoupon(cart.id, coupon.id);

    const updated = await this.cartDao.findCartByOwner(owner);
    return mapCartToResponse(updated ?? { ...cart, coupon });
  }

  async removeCoupon(owner: CartOwner): Promise<CartResponse> {
    const cart = await this.cartDao.getOrCreateCart(owner);
    if (cart.coupon !== null) {
      await this.cartDao.setCartCoupon(cart.id, null);
    }
    const updated = await this.cartDao.findCartByOwner(owner);
    return mapCartToResponse(updated ?? { ...cart, coupon: null });
  }

  async mergeGuestCartIntoUserCart(
    guestSessionId: string | undefined,
    userId: number,
  ): Promise<void> {
    const normalized = guestSessionId?.trim() ?? '';
    if (!isValidCartSessionId(normalized)) {
      return;
    }

    const merged = await this.cartDao.mergeGuestCartToUser(normalized, userId);
    if (!merged) {
      return;
    }

    const userCart = await this.cartDao.findCartByOwner({
      type: 'user',
      userId,
    });
    if (userCart) {
      await this.clearInvalidCouponIfNeeded(userCart);
    }
  }

  private async clearInvalidCouponIfNeeded(
    cart: CartRecord,
  ): Promise<CartRecord> {
    if (!cart.coupon) {
      return cart;
    }
    const subtotal = cart.items.reduce(
      (sum, item) => sum + item.variant.price * item.quantity,
      0,
    );
    if (validateCouponForCart(cart.coupon, subtotal) !== null) {
      await this.cartDao.setCartCoupon(cart.id, null);
      return { ...cart, coupon: null };
    }
    return cart;
  }

  private throwStockExceeded(requested: number, available: number): never {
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

  private throwInvalidCoupon(message: string): never {
    throw new UnprocessableEntityException({
      statusCode: 422,
      message,
      errors: {
        code: [message],
      },
    });
  }
}

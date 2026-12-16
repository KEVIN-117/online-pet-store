import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { envs } from '../../core/config/envs';
import { ZodValidationPipe } from '../../core/pipes/zod-validation.pipe';
import { CartService } from './cart.service';
import { AddCartItemDto, addCartItemSchema } from './dto/add-cart-item.dto';
import { ApplyCouponDto, applyCouponSchema } from './dto/apply-coupon.dto';
import { cartItemIdParamSchema } from './dto/cart-item-id.dto';
import {
  UpdateCartItemDto,
  updateCartItemSchema,
} from './dto/update-cart-item.dto';
import { CartOwnerGuard, RequireCartOwner } from './guards/cart-owner.guard';
import type { CartOwner, CartRequest } from './interfaces/cart-owner.interface';
import type { CartResponse } from './interfaces/cart-responses.interface';

@ApiTags('Cart')
@Controller('v1/cart')
@UseGuards(CartOwnerGuard)
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  async getCart(
    @Req() req: CartRequest,
    @Res({ passthrough: true }) res: Response,
  ): Promise<CartResponse> {
    const owner = this.requireOwner(req);
    const cart = await this.cartService.getCart(owner);
    this.attachGuestCookieIfNew(res, owner);
    return cart;
  }

  @Post('items')
  @HttpCode(HttpStatus.CREATED)
  async addItem(
    @Body(new ZodValidationPipe(addCartItemSchema)) dto: AddCartItemDto,
    @Req() req: CartRequest,
    @Res({ passthrough: true }) res: Response,
  ): Promise<CartResponse> {
    const owner = this.requireOwner(req);
    const cart = await this.cartService.addItem(owner, dto);
    this.attachGuestCookieIfNew(res, owner);
    return cart;
  }

  @Patch('items/:itemId')
  @RequireCartOwner()
  async updateItem(
    @Param('itemId', new ZodValidationPipe(cartItemIdParamSchema))
    itemId: number,
    @Body(new ZodValidationPipe(updateCartItemSchema)) dto: UpdateCartItemDto,
    @Req() req: CartRequest,
  ): Promise<CartResponse> {
    const owner = this.requireOwner(req);
    return this.cartService.updateItem(owner, itemId, dto);
  }

  @Delete('items/:itemId')
  @RequireCartOwner()
  async removeItem(
    @Param('itemId', new ZodValidationPipe(cartItemIdParamSchema))
    itemId: number,
    @Req() req: CartRequest,
  ): Promise<CartResponse> {
    const owner = this.requireOwner(req);
    return this.cartService.removeItem(owner, itemId);
  }

  @Post('coupon')
  @HttpCode(HttpStatus.OK)
  @RequireCartOwner()
  async applyCoupon(
    @Body(new ZodValidationPipe(applyCouponSchema)) dto: ApplyCouponDto,
    @Req() req: CartRequest,
  ): Promise<CartResponse> {
    const owner = this.requireOwner(req);
    return this.cartService.applyCoupon(owner, dto);
  }

  @Delete('coupon')
  @HttpCode(HttpStatus.OK)
  @RequireCartOwner()
  async removeCoupon(@Req() req: CartRequest): Promise<CartResponse> {
    const owner = this.requireOwner(req);
    return this.cartService.removeCoupon(owner);
  }

  private requireOwner(req: CartRequest): CartOwner {
    if (!req.cartOwner) {
      throw new UnauthorizedException('Sesión de carrito requerida.');
    }
    return req.cartOwner;
  }

  private attachGuestCookieIfNew(res: Response, owner: CartOwner): void {
    if (owner.type === 'guest' && owner.isNewSession) {
      res.cookie(envs.CART_SESSION_COOKIE_NAME, owner.sessionId, {
        httpOnly: true,
        secure: envs.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
      });
    }
  }
}

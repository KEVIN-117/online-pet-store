import { Module } from '@nestjs/common';
import { PrismaModule } from '../../core/prisma/prisma.module';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';
import { CartDao } from './dao/cart.dao';
import { CartOwnerGuard } from './guards/cart-owner.guard';

@Module({
  imports: [PrismaModule],
  controllers: [CartController],
  providers: [CartDao, CartOwnerGuard, CartService],
  exports: [CartDao, CartService],
})
export class CartModule {}

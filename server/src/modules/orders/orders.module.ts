import { Module } from '@nestjs/common';
import { envs } from '../../core/config/envs';
import { PrismaModule } from '../../core/prisma/prisma.module';
import { OrderDao } from './dao/order.dao';
import { OrderPlacedListener } from './events/order-placed.listener';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { OrderConfirmationMailProcessor } from './processors/order-confirmation-mail.processor';

@Module({
  imports: [PrismaModule],
  controllers: [OrdersController],
  providers: [
    OrderDao,
    OrdersService,
    OrderPlacedListener,
    ...(envs.BULLMQ_ENABLED ? [OrderConfirmationMailProcessor] : []),
  ],
  exports: [OrderDao, OrdersService],
})
export class OrdersModule {}

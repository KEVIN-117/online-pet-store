import { Module } from '@nestjs/common';
import { PrismaModule } from '../../core/prisma/prisma.module';
import { OrderDao } from './dao/order.dao';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';

@Module({
  imports: [PrismaModule],
  controllers: [OrdersController],
  providers: [OrderDao, OrdersService],
  exports: [OrderDao, OrdersService],
})
export class OrdersModule {}

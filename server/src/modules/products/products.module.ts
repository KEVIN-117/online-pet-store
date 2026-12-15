import { Module } from '@nestjs/common';
import { PrismaModule } from '../../app/core/prisma/prisma.module';
import { ProductsService } from './products.service';

@Module({
  imports: [PrismaModule],
  providers: [ProductsService],
  exports: [ProductsService],
})
export class ProductsModule {}

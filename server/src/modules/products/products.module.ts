import { Module } from '@nestjs/common';
import { PrismaModule } from '../../core/prisma/prisma.module';
import { CatalogController } from './catalog.controller';
import { CatalogService } from './catalog.service';
import { CatalogDao } from './dao/catalog.dao';
import { ProductsDao } from './dao/products.dao';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';

@Module({
  imports: [PrismaModule],
  controllers: [ProductsController, CatalogController],
  providers: [ProductsDao, ProductsService, CatalogDao, CatalogService],
  exports: [ProductsService],
})
export class ProductsModule {}

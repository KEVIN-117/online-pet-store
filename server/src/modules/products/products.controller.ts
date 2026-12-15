import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ZodValidationPipe } from '../../core/pipes/zod-validation.pipe';
import {
  listProductsQuerySchema,
  type ListProductsQueryDto,
} from './dto/list-products.dto';
import { productSlugParamSchema } from './dto/product-slug.dto';
import { ProductsService } from './products.service';

@ApiTags('Catalog')
@Controller('v1/products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  listCatalog(
    @Query(new ZodValidationPipe(listProductsQuerySchema))
    query: ListProductsQueryDto,
  ) {
    return this.productsService.listCatalog(query);
  }

  @Get(':slug')
  getProductDetail(
    @Param('slug', new ZodValidationPipe(productSlugParamSchema))
    slug: string,
  ) {
    return this.productsService.getProductDetailBySlug(slug);
  }
}

import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ZodValidationPipe } from '../../core/pipes/zod-validation.pipe';
import { CatalogService } from './catalog.service';
import {
  listCategoriesQuerySchema,
  type ListCategoriesQueryDto,
} from './dto/list-categories.dto';

@ApiTags('Catalog')
@Controller('v1')
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get('pet-types')
  listPetTypes() {
    return this.catalogService.listPetTypes();
  }

  @Get('categories')
  listCategories(
    @Query(new ZodValidationPipe(listCategoriesQuerySchema))
    query: ListCategoriesQueryDto,
  ) {
    return this.catalogService.listCategories(query);
  }
}

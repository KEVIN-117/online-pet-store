import { Injectable } from '@nestjs/common';
import { CatalogDao } from './dao/catalog.dao';
import type { ListCategoriesQueryDto } from './dto/list-categories.dto';
import type {
  CategoryListResponseDto,
  PetTypeListResponseDto,
} from './interfaces/product-responses.interface';
import { mapCategoryList, mapPetTypeList } from './mappers/catalog.mapper';

@Injectable()
export class CatalogService {
  constructor(private readonly catalogDao: CatalogDao) {}

  async listPetTypes(): Promise<PetTypeListResponseDto> {
    return mapPetTypeList(await this.catalogDao.findPetTypes());
  }

  async listCategories(
    query: ListCategoriesQueryDto,
  ): Promise<CategoryListResponseDto> {
    return mapCategoryList(
      await this.catalogDao.findCategories(query.pet_type),
    );
  }
}

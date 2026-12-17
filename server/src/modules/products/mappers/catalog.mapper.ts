import type {
  CatalogCategoryRecord,
  CatalogPetTypeRecord,
} from '../interfaces/catalog-records.interface';
import type {
  CategoryListResponseDto,
  PetTypeListResponseDto,
} from '../interfaces/product-responses.interface';

const byName = (a: { name: string; id: number }, b: typeof a): number =>
  a.name.localeCompare(b.name, 'es') || a.id - b.id;

export function mapPetTypeList(
  records: CatalogPetTypeRecord[],
): PetTypeListResponseDto {
  return {
    data: records
      .filter((record) => record.active)
      .sort(byName)
      .map(({ id, name, slug, active }) => ({ id, name, slug, active })),
  };
}

export function mapCategoryList(
  records: CatalogCategoryRecord[],
): CategoryListResponseDto {
  return {
    data: [...records]
      .sort(byName)
      .map(({ id, name, slug, petTypeId }) => ({ id, name, slug, petTypeId })),
  };
}

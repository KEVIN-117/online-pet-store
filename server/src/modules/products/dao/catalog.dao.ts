import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../core/prisma/prisma.service';
import type {
  CatalogCategoryRecord,
  CatalogPetTypeRecord,
} from '../interfaces/catalog-records.interface';

@Injectable()
export class CatalogDao {
  constructor(private readonly prisma: PrismaService) {}

  async findPetTypes(): Promise<CatalogPetTypeRecord[]> {
    const petTypes = await this.prisma.orm.public.PetType.where({
      active: true,
    }).all();
    return petTypes.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      active: p.active,
    }));
  }

  async findCategories(petTypeSlug?: string): Promise<CatalogCategoryRecord[]> {
    let categories;
    if (petTypeSlug === undefined) {
      categories = await this.prisma.orm.public.Category.all();
    } else {
      const petType = await this.prisma.orm.public.PetType.where({
        slug: petTypeSlug,
      }).first();
      if (!petType) {
        return [];
      }
      categories = await this.prisma.orm.public.Category.where({
        petTypeId: petType.id,
      }).all();
    }
    return categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      petTypeId: c.petTypeId,
    }));
  }
}

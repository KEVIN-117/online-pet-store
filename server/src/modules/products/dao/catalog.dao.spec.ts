import type { PrismaService } from '../../../core/prisma/prisma.service';
import { CatalogDao } from './catalog.dao';

type Row = Record<string, unknown>;

function createFakeTable(rows: Row[]) {
  const wheres: Row[] = [];
  const all = jest.fn(() => Promise.resolve(rows));
  const table = {
    all,
    where: jest.fn((filter: Row) => {
      wheres.push(filter);
      const matching = rows.filter((row) =>
        Object.entries(filter).every(([key, value]) => row[key] === value),
      );
      return {
        all: () => Promise.resolve(matching),
        first: () => Promise.resolve(matching[0] ?? null),
      };
    }),
  };
  return { table, wheres, all };
}

function createDao(petTypes: Row[], categories: Row[]) {
  const petType = createFakeTable(petTypes);
  const category = createFakeTable(categories);
  const prisma = {
    orm: { public: { PetType: petType.table, Category: category.table } },
  } as unknown as PrismaService;
  return { dao: new CatalogDao(prisma), petType, category };
}

const petTypes = [
  { id: 1, name: 'Perro', slug: 'perro', active: true },
  { id: 2, name: 'Gato', slug: 'gato', active: true },
];
const categories = [
  { id: 10, name: 'Alimento', slug: 'alimento', petTypeId: 1 },
  { id: 11, name: 'Arena', slug: 'arena', petTypeId: 2 },
];

describe('CatalogDao', () => {
  it('findPetTypes consulta solo los activos', async () => {
    const { dao, petType } = createDao(
      [...petTypes, { id: 3, name: 'Hurón', slug: 'huron', active: false }],
      categories,
    );

    const result = await dao.findPetTypes();

    expect(petType.wheres).toEqual([{ active: true }]);
    expect(result.map((p) => p.slug)).toEqual(['perro', 'gato']);
  });

  it('findCategories con slug inexistente devuelve [] sin consultar categorías', async () => {
    const { dao, category } = createDao(petTypes, categories);

    await expect(dao.findCategories('dragon')).resolves.toEqual([]);

    expect(category.table.where).not.toHaveBeenCalled();
    expect(category.all).not.toHaveBeenCalled();
  });

  it('findCategories con slug válido filtra por petTypeId', async () => {
    const { dao, category } = createDao(petTypes, categories);

    const result = await dao.findCategories('gato');

    expect(category.wheres).toEqual([{ petTypeId: 2 }]);
    expect(result).toEqual([
      { id: 11, name: 'Arena', slug: 'arena', petTypeId: 2 },
    ]);
  });

  it('findCategories sin slug devuelve todas', async () => {
    const { dao } = createDao(petTypes, categories);

    await expect(dao.findCategories()).resolves.toHaveLength(2);
  });
});

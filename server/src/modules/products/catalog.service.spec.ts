import { Test, TestingModule } from '@nestjs/testing';
import { CatalogService } from './catalog.service';
import { CatalogDao } from './dao/catalog.dao';

describe('CatalogService', () => {
  let service: CatalogService;
  const findPetTypesMock = jest.fn();
  const findCategoriesMock = jest.fn();

  beforeEach(async () => {
    findPetTypesMock.mockReset();
    findCategoriesMock.mockReset();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CatalogService,
        {
          provide: CatalogDao,
          useValue: {
            findPetTypes: findPetTypesMock,
            findCategories: findCategoriesMock,
          },
        },
      ],
    }).compile();
    service = module.get(CatalogService);
  });

  it('listPetTypes devuelve solo los activos', async () => {
    findPetTypesMock.mockResolvedValueOnce([
      { id: 1, name: 'Perro', slug: 'perro', active: true },
      { id: 2, name: 'Hurón', slug: 'huron', active: false },
    ]);

    await expect(service.listPetTypes()).resolves.toEqual({
      data: [{ id: 1, name: 'Perro', slug: 'perro', active: true }],
    });
  });

  it('listCategories pasa el slug al DAO', async () => {
    findCategoriesMock.mockResolvedValueOnce([
      { id: 4, name: 'Alimento', slug: 'alimento', petTypeId: 1 },
    ]);

    const result = await service.listCategories({ pet_type: 'perro' });

    expect(findCategoriesMock).toHaveBeenCalledWith('perro');
    expect(result.data).toHaveLength(1);
  });

  it('listCategories sin filtro consulta todas', async () => {
    findCategoriesMock.mockResolvedValueOnce([]);

    await expect(service.listCategories({})).resolves.toEqual({ data: [] });
    expect(findCategoriesMock).toHaveBeenCalledWith(undefined);
  });
});

import { mapCategoryList, mapPetTypeList } from './catalog.mapper';

describe('catalog.mapper', () => {
  it('mapPetTypeList solo deja los activos, ordenados por nombre', () => {
    const result = mapPetTypeList([
      { id: 2, name: 'Gato', slug: 'gato', active: true },
      { id: 3, name: 'Hurón', slug: 'huron', active: false },
      { id: 1, name: 'Perro', slug: 'perro', active: true },
    ]);

    expect(result).toEqual({
      data: [
        { id: 2, name: 'Gato', slug: 'gato', active: true },
        { id: 1, name: 'Perro', slug: 'perro', active: true },
      ],
    });
  });

  it('mapCategoryList ordena por nombre y expone los campos del contrato', () => {
    const result = mapCategoryList([
      { id: 5, name: 'Snacks', slug: 'snacks', petTypeId: 1 },
      { id: 4, name: 'Alimento', slug: 'alimento', petTypeId: 1 },
    ]);

    expect(result).toEqual({
      data: [
        { id: 4, name: 'Alimento', slug: 'alimento', petTypeId: 1 },
        { id: 5, name: 'Snacks', slug: 'snacks', petTypeId: 1 },
      ],
    });
  });
});

import { mapProductToSummary } from './products.mapper';
import type { CatalogProductRecord } from '../dao/products.dao';

describe('mapProductToSummary', () => {
  it('mapea un registro del DAO al contrato ProductSummary con precio mínimo, descuento e imagen principal', () => {
    const record: CatalogProductRecord = {
      id: 100,
      name: 'Croquetas Perro Adulto',
      slug: 'croquetas-perro-adulto',
      description: 'Alimento balanceado',
      rating: 480,
      active: true,
      brand: { id: 3, name: 'PetChoice', slug: 'petchoice' },
      category: {
        id: 10,
        name: 'Alimento Seco',
        slug: 'alimento',
        petTypeId: 1,
      },
      petType: { id: 1, name: 'Perros', slug: 'perro', active: true },
      variants: [
        {
          id: 26,
          presentation: '10 kg',
          sku: 'DOG-CROQ-10KG',
          price: 14990,
          previousPrice: null,
          stock: 0,
        },
        {
          id: 25,
          presentation: '3 kg',
          sku: 'DOG-CROQ-3KG',
          price: 5490,
          previousPrice: 6490,
          stock: 12,
        },
      ],
      images: [
        {
          id: 102,
          url: 'https://cdn.petshop.local/2.jpg',
          alt: 'Secundaria',
          position: 2,
        },
        {
          id: 101,
          url: 'https://cdn.petshop.local/1.jpg',
          alt: 'Principal',
          position: 0,
        },
      ],
    };

    const summary = mapProductToSummary(record);

    expect(summary).toEqual({
      id: 100,
      name: 'Croquetas Perro Adulto',
      slug: 'croquetas-perro-adulto',
      rating: 480,
      active: true,
      brand: { id: 3, name: 'PetChoice', slug: 'petchoice' },
      category: {
        id: 10,
        name: 'Alimento Seco',
        slug: 'alimento',
        petTypeId: 1,
      },
      petType: { id: 1, name: 'Perros', slug: 'perro', active: true },
      price: 5490,
      previousPrice: 6490,
      discountPercent: 15,
      inStock: true,
      primaryImage: {
        id: 101,
        url: 'https://cdn.petshop.local/1.jpg',
        alt: 'Principal',
        position: 0,
      },
    });
  });
});

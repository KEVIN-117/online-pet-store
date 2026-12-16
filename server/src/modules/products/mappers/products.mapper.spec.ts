import { mapProductToDetail, mapProductToSummary } from './products.mapper';
import type { CatalogProductRecord } from '../interfaces/catalog-records.interface';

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

  it('mapProductToDetail incluye disponible: false en variante sin stock y mapea relacionados', () => {
    const product: CatalogProductRecord = {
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
          id: 101,
          url: 'https://cdn.petshop.local/1.jpg',
          alt: 'Principal',
          position: 0,
        },
      ],
    };

    const related: CatalogProductRecord = {
      ...product,
      id: 101,
      name: 'Snacks Perro',
      slug: 'snacks-perro',
      variants: [
        {
          id: 30,
          presentation: '500 g',
          sku: 'DOG-SNACK-500G',
          price: 2500,
          previousPrice: null,
          stock: 4,
        },
      ],
    };

    const detail = mapProductToDetail(product, [related]);

    expect(detail.variants).toEqual([
      {
        id: 25,
        presentation: '3 kg',
        sku: 'DOG-CROQ-3KG',
        price: 5490,
        previousPrice: 6490,
        discountPercent: 15,
        stock: 12,
        disponible: true,
      },
      {
        id: 26,
        presentation: '10 kg',
        sku: 'DOG-CROQ-10KG',
        price: 14990,
        previousPrice: null,
        discountPercent: 0,
        stock: 0,
        disponible: false,
      },
    ]);
    expect(detail.related).toHaveLength(1);
    expect(detail.related[0].id).toBe(101);
  });
});

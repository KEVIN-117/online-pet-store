import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ProductsDao } from './dao/products.dao';
import type { CatalogProductRecord } from './interfaces/catalog-records.interface';
import { ProductsService } from './products.service';

function makeProduct(
  overrides: Partial<CatalogProductRecord> & { id: number },
): CatalogProductRecord {
  const id = overrides.id;
  return {
    id,
    name: `Producto ${id}`,
    slug: `producto-${id}`,
    description: null,
    rating: 400,
    active: true,
    brand: { id: 1, name: 'PetChoice', slug: 'petchoice' },
    category: { id: 1, name: 'Alimento', slug: 'alimento', petTypeId: 1 },
    petType: { id: 1, name: 'Perro', slug: 'perro', active: true },
    variants: [
      {
        id: id * 10,
        presentation: '3 kg',
        sku: `SKU-${id}`,
        price: 5000,
        previousPrice: null,
        stock: 10,
      },
    ],
    images: [],
    ...overrides,
  };
}

describe('ProductsService', () => {
  let service: ProductsService;
  const createVariantMock = jest.fn();
  const findActiveCatalogProductsMock = jest.fn();
  const findActiveProductBySlugMock = jest.fn();
  const findActiveRelatedProductsMock = jest.fn();

  beforeEach(async () => {
    createVariantMock.mockReset();
    findActiveCatalogProductsMock.mockReset();
    findActiveProductBySlugMock.mockReset();
    findActiveRelatedProductsMock.mockReset();

    const daoMock = {
      createVariant: createVariantMock,
      findActiveCatalogProducts: findActiveCatalogProductsMock,
      findActiveProductBySlug: findActiveProductBySlugMock,
      findActiveRelatedProducts: findActiveRelatedProductsMock,
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        {
          provide: ProductsDao,
          useValue: daoMock,
        },
      ],
    }).compile();

    service = module.get<ProductsService>(ProductsService);
  });

  describe('createVariant', () => {
    it('calcula el porcentaje de descuento de una variante', () => {
      expect(service.getVariantDiscountPercent(5490, 6490)).toBe(15);
    });

    it('crea una variante válida y retorna el porcentaje de descuento calculado', async () => {
      createVariantMock.mockResolvedValueOnce({
        id: 1,
        productId: 10,
        presentation: '3 kg',
        sku: 'DOG-FOOD-3KG',
        price: 5490,
        previousPrice: 6490,
        stock: 12,
      });

      const result = await service.createVariant({
        productId: 10,
        presentation: '3 kg',
        sku: 'DOG-FOOD-3KG',
        price: 5490,
        previousPrice: 6490,
        stock: 12,
      });

      expect(createVariantMock).toHaveBeenCalledTimes(1);
      expect(result.discountPercent).toBe(15);
    });

    it('rechaza guardar una segunda variante con SKU duplicado con ConflictException', async () => {
      const pgUniqueError = Object.assign(
        new Error(
          'duplicate key value violates unique constraint "ProductVariant_sku_key"',
        ),
        { code: '23505' },
      );
      createVariantMock.mockRejectedValueOnce(pgUniqueError);

      await expect(
        service.createVariant({
          productId: 10,
          presentation: '3 kg',
          sku: 'DOG-FOOD-3KG',
          price: 5490,
          previousPrice: 6490,
          stock: 5,
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('listCatalog', () => {
    it('devuelve solo productos activos y combina filtros pet_type + category + q + precio + stock + oferta', async () => {
      findActiveCatalogProductsMock.mockResolvedValueOnce([
        makeProduct({
          id: 1,
          name: 'Croquetas Premium',
          brand: { id: 1, name: 'RoyalPet', slug: 'royalpet' },
          petType: { id: 1, name: 'Perro', slug: 'perro', active: true },
          category: { id: 1, name: 'Alimento', slug: 'alimento', petTypeId: 1 },
          variants: [
            {
              id: 11,
              presentation: '3 kg',
              sku: 'P1',
              price: 5490,
              previousPrice: 6490,
              stock: 8,
            },
          ],
        }),
        makeProduct({
          id: 2,
          name: 'Inactivo Perro',
          active: false,
        }),
        makeProduct({
          id: 3,
          name: 'Arena Gato',
          petType: { id: 2, name: 'Gato', slug: 'gato', active: true },
          category: { id: 2, name: 'Higiene', slug: 'higiene', petTypeId: 2 },
        }),
        makeProduct({
          id: 4,
          name: 'Collar Perro',
          petType: { id: 1, name: 'Perro', slug: 'perro', active: true },
          category: {
            id: 3,
            name: 'Accesorios',
            slug: 'accesorios',
            petTypeId: 1,
          },
        }),
      ]);

      const result = await service.listCatalog({
        pet_type: 'perro',
        category: 'alimento',
        precio_min: 4000,
        precio_max: 6000,
        in_stock: true,
        on_sale: true,
        q: 'royal',
        sort: 'relevance',
        page: 1,
        limit: 12,
      });

      expect(result.data).toHaveLength(1);
      expect(result.data[0].id).toBe(1);
      expect(result.data[0].discountPercent).toBe(15);
      expect(result.meta).toEqual({
        page: 1,
        limit: 12,
        total: 1,
        totalPages: 1,
      });
    });

    it('ordena por price_asc, price_desc y rating_desc', async () => {
      const fixture = [
        makeProduct({
          id: 1,
          rating: 420,
          variants: [
            {
              id: 11,
              presentation: '1 kg',
              sku: 'S1',
              price: 7000,
              previousPrice: null,
              stock: 5,
            },
          ],
        }),
        makeProduct({
          id: 2,
          rating: 490,
          variants: [
            {
              id: 21,
              presentation: '1 kg',
              sku: 'S2',
              price: 3000,
              previousPrice: null,
              stock: 5,
            },
          ],
        }),
        makeProduct({
          id: 3,
          rating: 450,
          variants: [
            {
              id: 31,
              presentation: '1 kg',
              sku: 'S3',
              price: 9000,
              previousPrice: null,
              stock: 5,
            },
          ],
        }),
      ];

      findActiveCatalogProductsMock.mockResolvedValue(fixture);

      const asc = await service.listCatalog({
        sort: 'price_asc',
        page: 1,
        limit: 12,
      });
      expect(asc.data.map((p) => p.id)).toEqual([2, 1, 3]);

      const desc = await service.listCatalog({
        sort: 'price_desc',
        page: 1,
        limit: 12,
      });
      expect(desc.data.map((p) => p.id)).toEqual([3, 1, 2]);

      const rating = await service.listCatalog({
        sort: 'rating_desc',
        page: 1,
        limit: 12,
      });
      expect(rating.data.map((p) => p.id)).toEqual([2, 3, 1]);
    });

    it('ordena bestsellers excluyendo productos sin stock y desempata por id ascendente', async () => {
      findActiveCatalogProductsMock.mockResolvedValueOnce([
        makeProduct({
          id: 1,
          rating: 500,
          variants: [
            {
              id: 11,
              presentation: '1 kg',
              sku: 'B1',
              price: 4000,
              previousPrice: null,
              stock: 0,
            },
          ],
        }),
        makeProduct({
          id: 2,
          rating: 460,
          variants: [
            {
              id: 21,
              presentation: '1 kg',
              sku: 'B2',
              price: 4000,
              previousPrice: null,
              stock: 3,
            },
          ],
        }),
        makeProduct({
          id: 3,
          rating: 490,
          variants: [
            {
              id: 31,
              presentation: '1 kg',
              sku: 'B3',
              price: 4000,
              previousPrice: null,
              stock: 5,
            },
          ],
        }),
        makeProduct({
          id: 4,
          rating: 490,
          variants: [
            {
              id: 41,
              presentation: '1 kg',
              sku: 'B4',
              price: 4000,
              previousPrice: null,
              stock: 2,
            },
          ],
        }),
      ]);

      const bestsellers = await service.listCatalog({
        sort: 'bestsellers',
        page: 1,
        limit: 12,
      });

      expect(bestsellers.data.map((p) => p.id)).toEqual([3, 4, 2]);
      expect(bestsellers.meta.total).toBe(3);
    });

    it('pagina 30 productos activos en página 3 devolviendo 6 productos y total 30', async () => {
      const thirtyProducts = Array.from({ length: 30 }, (_, idx) =>
        makeProduct({ id: idx + 1 }),
      );
      findActiveCatalogProductsMock.mockResolvedValueOnce(thirtyProducts);

      const page3 = await service.listCatalog({
        sort: 'relevance',
        page: 3,
        limit: 12,
      });

      expect(page3.data).toHaveLength(6);
      expect(page3.data.map((p) => p.id)).toEqual([25, 26, 27, 28, 29, 30]);
      expect(page3.meta).toEqual({
        page: 3,
        limit: 12,
        total: 30,
        totalPages: 3,
      });
    });
  });

  describe('getProductDetailBySlug', () => {
    it('lanza NotFoundException (404) cuando el producto no existe o está inactivo', async () => {
      findActiveProductBySlugMock.mockResolvedValueOnce(null);
      await expect(
        service.getProductDetailBySlug('inexistente'),
      ).rejects.toThrow(NotFoundException);

      findActiveProductBySlugMock.mockResolvedValueOnce(
        makeProduct({ id: 9, slug: 'oculto', active: false }),
      );
      await expect(service.getProductDetailBySlug('oculto')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('devuelve variantes con disponible: false si stock es 0 y hasta 4 relacionados de su categoría sin incluirse', async () => {
      const target = makeProduct({
        id: 10,
        slug: 'croquetas-adulto',
        category: { id: 2, name: 'Alimento', slug: 'alimento', petTypeId: 1 },
        variants: [
          {
            id: 101,
            presentation: '3 kg',
            sku: 'CROQ-3KG',
            price: 5490,
            previousPrice: 6490,
            stock: 5,
          },
          {
            id: 102,
            presentation: '10 kg',
            sku: 'CROQ-10KG',
            price: 12990,
            previousPrice: null,
            stock: 0,
          },
        ],
      });

      findActiveProductBySlugMock.mockResolvedValueOnce(target);
      findActiveRelatedProductsMock.mockResolvedValueOnce([
        target,
        makeProduct({
          id: 11,
          category: { id: 2, name: 'Alimento', slug: 'alimento', petTypeId: 1 },
        }),
        makeProduct({
          id: 12,
          category: { id: 2, name: 'Alimento', slug: 'alimento', petTypeId: 1 },
        }),
        makeProduct({
          id: 13,
          category: { id: 2, name: 'Alimento', slug: 'alimento', petTypeId: 1 },
        }),
        makeProduct({
          id: 14,
          category: { id: 2, name: 'Alimento', slug: 'alimento', petTypeId: 1 },
        }),
        makeProduct({
          id: 15,
          category: { id: 2, name: 'Alimento', slug: 'alimento', petTypeId: 1 },
        }),
        makeProduct({
          id: 16,
          category: { id: 99, name: 'Otra', slug: 'otra', petTypeId: 1 },
        }),
      ]);

      const detail = await service.getProductDetailBySlug('croquetas-adulto');

      expect(detail.variants).toEqual([
        expect.objectContaining({
          sku: 'CROQ-3KG',
          discountPercent: 15,
          stock: 5,
          disponible: true,
        }),
        expect.objectContaining({
          sku: 'CROQ-10KG',
          discountPercent: 0,
          stock: 0,
          disponible: false,
        }),
      ]);
      expect(detail.related).toHaveLength(4);
      expect(detail.related.map((p) => p.id)).toEqual([11, 12, 13, 14]);
      expect(detail.related.every((p) => p.category.id === 2)).toBe(true);
      expect(detail.related.some((p) => p.id === target.id)).toBe(false);
    });
  });
});

import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/core/prisma/prisma.service';
import { ProductsDao } from '../src/modules/products/dao/products.dao';
import type { CatalogProductRecord } from '../src/modules/products/interfaces/catalog-records.interface';

function makeRecord(
  overrides: Partial<CatalogProductRecord> & { id: number },
): CatalogProductRecord {
  const id = overrides.id;
  return {
    id,
    name: `Producto ${id}`,
    slug: `producto-${id}`,
    description: null,
    rating: 400 + (id % 100),
    active: true,
    brand: { id: 1, name: 'PetChoice', slug: 'petchoice' },
    category: { id: 1, name: 'Alimento', slug: 'alimento', petTypeId: 1 },
    petType: { id: 1, name: 'Perro', slug: 'perro', active: true },
    variants: [
      {
        id: id * 10,
        presentation: '3 kg',
        sku: `SKU-${id}`,
        price: 5000 + id * 100,
        previousPrice: null,
        stock: 10,
      },
    ],
    images: [],
    ...overrides,
  };
}

describe('GET /api/v1/products (e2e)', () => {
  let app: INestApplication;
  const findActiveCatalogProductsMock = jest.fn();
  const findActiveProductBySlugMock = jest.fn();
  const findActiveRelatedProductsMock = jest.fn();

  beforeEach(async () => {
    findActiveCatalogProductsMock.mockReset();
    findActiveProductBySlugMock.mockReset();
    findActiveRelatedProductsMock.mockReset();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({ onModuleDestroy: jest.fn() })
      .overrideProvider(ProductsDao)
      .useValue({
        findActiveCatalogProducts: findActiveCatalogProductsMock,
        findActiveProductBySlug: findActiveProductBySlugMock,
        findActiveRelatedProducts: findActiveRelatedProductsMock,
        createVariant: jest.fn(),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('C1: devuelve solo productos activos', async () => {
    findActiveCatalogProductsMock.mockResolvedValueOnce([
      makeRecord({ id: 1, active: true }),
      makeRecord({ id: 2, active: false }),
    ]);

    const res = await request(app.getHttpServer())
      .get('/api/v1/products')
      .expect(200);

    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].id).toBe(1);
    expect(res.body.meta.total).toBe(1);
  });

  it('C2: filtra combinando pet_type=perro y category=alimento', async () => {
    findActiveCatalogProductsMock.mockResolvedValueOnce([
      makeRecord({
        id: 1,
        petType: { id: 1, name: 'Perro', slug: 'perro', active: true },
        category: { id: 1, name: 'Alimento', slug: 'alimento', petTypeId: 1 },
      }),
      makeRecord({
        id: 2,
        petType: { id: 2, name: 'Gato', slug: 'gato', active: true },
        category: { id: 1, name: 'Alimento', slug: 'alimento', petTypeId: 2 },
      }),
      makeRecord({
        id: 3,
        petType: { id: 1, name: 'Perro', slug: 'perro', active: true },
        category: { id: 2, name: 'Juguetes', slug: 'juguetes', petTypeId: 1 },
      }),
    ]);

    const res = await request(app.getHttpServer())
      .get('/api/v1/products?pet_type=perro&category=alimento')
      .expect(200);

    expect(res.body.data.map((p: { id: number }) => p.id)).toEqual([1]);
    expect(res.body.meta.total).toBe(1);
  });

  it('C3: responde 422 con error en precio_min cuando precio_min > precio_max', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/products?precio_min=8000&precio_max=5000')
      .expect(422);

    expect(res.body).toMatchObject({
      statusCode: 422,
      message: 'Validation failed',
      errors: {
        precio_min: [expect.any(String)],
      },
    });
    expect(findActiveCatalogProductsMock).not.toHaveBeenCalled();
  });

  it('C4: ordena por price_asc, price_desc, rating_desc y bestsellers (solo con stock)', async () => {
    const fixture = [
      makeRecord({
        id: 1,
        rating: 500,
        variants: [
          {
            id: 11,
            presentation: '1 kg',
            sku: 'S1',
            price: 8000,
            previousPrice: null,
            stock: 0,
          },
        ],
      }),
      makeRecord({
        id: 2,
        rating: 430,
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
      makeRecord({
        id: 3,
        rating: 490,
        variants: [
          {
            id: 31,
            presentation: '1 kg',
            sku: 'S3',
            price: 6000,
            previousPrice: null,
            stock: 4,
          },
        ],
      }),
    ];
    findActiveCatalogProductsMock.mockResolvedValue(fixture);

    const asc = await request(app.getHttpServer())
      .get('/api/v1/products?sort=price_asc')
      .expect(200);
    expect(asc.body.data.map((p: { id: number }) => p.id)).toEqual([2, 3, 1]);

    const desc = await request(app.getHttpServer())
      .get('/api/v1/products?sort=price_desc')
      .expect(200);
    expect(desc.body.data.map((p: { id: number }) => p.id)).toEqual([1, 3, 2]);

    const rating = await request(app.getHttpServer())
      .get('/api/v1/products?sort=rating_desc')
      .expect(200);
    expect(rating.body.data.map((p: { id: number }) => p.id)).toEqual([
      1, 3, 2,
    ]);

    const bestsellers = await request(app.getHttpServer())
      .get('/api/v1/products?sort=bestsellers')
      .expect(200);
    expect(bestsellers.body.data.map((p: { id: number }) => p.id)).toEqual([
      3, 2,
    ]);
  });

  it('C5: con 30 productos activos, page=3 devuelve 6 productos y total 30', async () => {
    const thirty = Array.from({ length: 30 }, (_, idx) =>
      makeRecord({ id: idx + 1 }),
    );
    findActiveCatalogProductsMock.mockResolvedValueOnce(thirty);

    const res = await request(app.getHttpServer())
      .get('/api/v1/products?page=3')
      .expect(200);

    expect(res.body.data).toHaveLength(6);
    expect(res.body.meta).toEqual({
      page: 3,
      limit: 12,
      total: 30,
      totalPages: 3,
    });
  });

  describe('GET /api/v1/products/:slug (SRV-004)', () => {
    it('C1: responde 404 cuando el producto no existe o está inactivo', async () => {
      findActiveProductBySlugMock.mockResolvedValueOnce(null);

      await request(app.getHttpServer())
        .get('/api/v1/products/no-existe')
        .expect(404);

      findActiveProductBySlugMock.mockResolvedValueOnce(
        makeRecord({ id: 50, slug: 'inactivo', active: false }),
      );

      await request(app.getHttpServer())
        .get('/api/v1/products/inactivo')
        .expect(404);
    });

    it('C2 y C3: devuelve variantes con stock 0 -> disponible: false y hasta 4 relacionados de la misma categoría sin incluirse', async () => {
      const target = makeRecord({
        id: 1,
        slug: 'croquetas-perro',
        category: { id: 5, name: 'Alimento', slug: 'alimento', petTypeId: 1 },
        variants: [
          {
            id: 11,
            presentation: '3 kg',
            sku: 'PERRO-3KG',
            price: 5490,
            previousPrice: 6490,
            stock: 8,
          },
          {
            id: 12,
            presentation: '10 kg',
            sku: 'PERRO-10KG',
            price: 12990,
            previousPrice: null,
            stock: 0,
          },
        ],
      });

      findActiveProductBySlugMock.mockResolvedValueOnce(target);
      findActiveRelatedProductsMock.mockResolvedValueOnce([
        makeRecord({
          id: 2,
          category: { id: 5, name: 'Alimento', slug: 'alimento', petTypeId: 1 },
        }),
        makeRecord({
          id: 3,
          category: { id: 5, name: 'Alimento', slug: 'alimento', petTypeId: 1 },
        }),
      ]);

      const res = await request(app.getHttpServer())
        .get('/api/v1/products/croquetas-perro')
        .expect(200);

      expect(res.body.id).toBe(1);
      expect(res.body.variants).toEqual([
        expect.objectContaining({
          sku: 'PERRO-3KG',
          price: 5490,
          previousPrice: 6490,
          discountPercent: 15,
          stock: 8,
          disponible: true,
        }),
        expect.objectContaining({
          sku: 'PERRO-10KG',
          price: 12990,
          previousPrice: null,
          discountPercent: 0,
          stock: 0,
          disponible: false,
        }),
      ]);
      expect(res.body.related.map((p: { id: number }) => p.id)).toEqual([2, 3]);
      expect(
        res.body.related.every(
          (p: { id: number; category: { id: number } }) =>
            p.category.id === 5 && p.id !== 1,
        ),
      ).toBe(true);
    });
  });
});

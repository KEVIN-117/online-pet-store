import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/core/prisma/prisma.service';
import { CatalogDao } from '../src/modules/products/dao/catalog.dao';

describe('Catálogo: pet-types y categories (e2e)', () => {
  let app: INestApplication;
  const findPetTypesMock = jest.fn();
  const findCategoriesMock = jest.fn();

  beforeEach(async () => {
    findPetTypesMock.mockReset();
    findCategoriesMock.mockReset();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({ onModuleDestroy: jest.fn() })
      .overrideProvider(CatalogDao)
      .useValue({
        findPetTypes: findPetTypesMock,
        findCategories: findCategoriesMock,
      })
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('A1: GET /api/v1/pet-types devuelve solo los activos', async () => {
    findPetTypesMock.mockResolvedValueOnce([
      { id: 1, name: 'Perro', slug: 'perro', active: true },
      { id: 2, name: 'Hurón', slug: 'huron', active: false },
    ]);

    const res = await request(app.getHttpServer())
      .get('/api/v1/pet-types')
      .expect(200);

    expect(res.body).toEqual({
      data: [{ id: 1, name: 'Perro', slug: 'perro', active: true }],
    });
  });

  it('A2: GET /api/v1/categories sin filtro devuelve todas', async () => {
    findCategoriesMock.mockResolvedValueOnce([
      { id: 4, name: 'Alimento', slug: 'alimento', petTypeId: 1 },
      { id: 6, name: 'Arena', slug: 'arena', petTypeId: 2 },
    ]);

    const res = await request(app.getHttpServer())
      .get('/api/v1/categories')
      .expect(200);

    expect(res.body.data).toHaveLength(2);
    expect(findCategoriesMock).toHaveBeenCalledWith(undefined);
  });

  it('A2: GET /api/v1/categories?pet_type=gato filtra por tipo', async () => {
    findCategoriesMock.mockResolvedValueOnce([
      { id: 6, name: 'Arena', slug: 'arena', petTypeId: 2 },
    ]);

    const res = await request(app.getHttpServer())
      .get('/api/v1/categories?pet_type=gato')
      .expect(200);

    expect(res.body).toEqual({
      data: [{ id: 6, name: 'Arena', slug: 'arena', petTypeId: 2 }],
    });
    expect(findCategoriesMock).toHaveBeenCalledWith('gato');
  });

  it('A2: un slug inexistente devuelve data vacío', async () => {
    findCategoriesMock.mockResolvedValueOnce([]);

    const res = await request(app.getHttpServer())
      .get('/api/v1/categories?pet_type=dragon')
      .expect(200);

    expect(res.body).toEqual({ data: [] });
  });

  it('A2: un slug con formato inválido responde 422 con error por campo', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/categories?pet_type=Perro%20X')
      .expect(422);

    expect(res.body).toMatchObject({
      statusCode: 422,
      errors: { pet_type: [expect.any(String)] },
    });
    expect(findCategoriesMock).not.toHaveBeenCalled();
  });
});

import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/core/prisma/prisma.service';
import { NewsletterDao } from '../src/modules/newsletter/dao/newsletter.dao';
import type { NewsletterSubscriptionRecord } from '../src/modules/newsletter/interfaces/newsletter.interface';

function createInMemoryNewsletterDao() {
  let nextId = 1;
  const byEmail = new Map<string, NewsletterSubscriptionRecord>();

  return {
    findByEmail: jest.fn(async (email: string) => {
      return byEmail.get(email) ?? null;
    }),
    create: jest.fn(async (email: string) => {
      if (byEmail.has(email)) {
        throw { sqlState: '23505' };
      }
      const record: NewsletterSubscriptionRecord = {
        id: nextId++,
        email,
        subscribedAt: new Date(),
      };
      byEmail.set(email, record);
      return record;
    }),
  };
}

describe('Newsletter (/api/v1/newsletter) (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const dao = createInMemoryNewsletterDao();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({ onModuleDestroy: jest.fn() })
      .overrideProvider(NewsletterDao)
      .useValue(dao)
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  it('C1, C2 y C3: 201 en correo nuevo normalizado, 422 en duplicado (case-insensitive) y 422 en correo inválido', async () => {
    // C3: correo inválido -> 422 con errors.email
    const invalidRes = await request(app.getHttpServer())
      .post('/api/v1/newsletter')
      .send({ email: 'no-es-un-correo' })
      .expect(422);
    expect(invalidRes.body.errors.email[0]).toMatch(
      /correo electrónico válido/i,
    );

    // C3: correo ausente -> 422 con errors.email
    const missingRes = await request(app.getHttpServer())
      .post('/api/v1/newsletter')
      .send({})
      .expect(422);
    expect(missingRes.body.errors.email[0]).toMatch(/requerido/i);

    // C1: correo válido nuevo (con espacios y mayúsculas) -> 201 normalizado
    const createdRes = await request(app.getHttpServer())
      .post('/api/v1/newsletter')
      .send({ email: '  Cliente@PetShop.local  ' })
      .expect(201);
    expect(createdRes.body.email).toBe('cliente@petshop.local');
    expect(new Date(createdRes.body.subscribedAt).toISOString()).toBe(
      createdRes.body.subscribedAt,
    );

    // C2: mismo correo otra vez (distinta capitalización) -> 422 con errors.email
    const duplicateRes = await request(app.getHttpServer())
      .post('/api/v1/newsletter')
      .send({ email: 'CLIENTE@petshop.local' })
      .expect(422);
    expect(duplicateRes.body.errors.email[0]).toMatch(/ya está suscrito/i);
  });
});

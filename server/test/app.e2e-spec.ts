import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';
import { PrismaService } from './../src/app/core/prisma/prisma.service';

describe('AppController (e2e)', () => {
  let app: INestApplication;
  let prismaMock: {
    onModuleInit: jest.Mock;
    onModuleDestroy: jest.Mock;
  };

  beforeEach(async () => {
    prismaMock = {
      onModuleInit: jest.fn(),
      onModuleDestroy: jest.fn(),
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('/api (GET)', () => {
    return request(app.getHttpServer())
      .get('/api')
      .expect(200)
      .expect('Hello World!');
  });

  it('/health (GET)', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect({ status: 'ok' });
  });

  it('invokes PrismaService onModuleDestroy when app closes', async () => {
    await app.close();
    expect(prismaMock.onModuleDestroy).toHaveBeenCalledTimes(1);
  });
});

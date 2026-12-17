import { Controller, Get, INestApplication, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ServeStaticModule } from '@nestjs/serve-static';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { serveStaticOptions } from '../src/core/config/serve-static.options';

@Controller('v1/ping')
class PingController {
  @Get()
  ping() {
    return { ok: true };
  }
}

// Se usa NestFactory (y no Test.createTestingModule) porque ServeStaticModule
// necesita el HttpAdapter real al construirse; con el módulo de testing queda
// como no-op y no reproduce el problema.
@Module({
  imports: [ServeStaticModule.forRoot(serveStaticOptions)],
  controllers: [PingController],
})
class StaticTestModule {}

describe('ServeStaticModule frente al prefijo /api (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await NestFactory.create(StaticTestModule, { logger: false });
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('A3: una ruta inexistente bajo /api responde 404 JSON, no index.html', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/no-existe')
      .expect(404);

    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toMatchObject({ statusCode: 404 });
  });

  it('A3: las rutas reales de /api siguen respondiendo', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/ping')
      .expect(200);

    expect(res.body).toEqual({ ok: true });
  });

  it('A3: / sigue sirviendo public/index.html', async () => {
    const res = await request(app.getHttpServer()).get('/').expect(200);

    expect(res.headers['content-type']).toMatch(/text\/html/);
  });
});

describe('AppModule real: ServeStatic con serveStaticOptions (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    // PrismaService crea el cliente de forma perezosa: sin consultas no toca la BD.
    app = await NestFactory.create(AppModule, { logger: false });
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('/api/v1/no-existe responde 404 JSON', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/no-existe')
      .expect(404);

    expect(res.headers['content-type']).toMatch(/application\/json/);
  });

  it('/health responde 200 JSON', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);

    expect(res.headers['content-type']).toMatch(/application\/json/);
  });

  it('/ responde 200 text/html', async () => {
    const res = await request(app.getHttpServer()).get('/').expect(200);

    expect(res.headers['content-type']).toMatch(/text\/html/);
  });
});

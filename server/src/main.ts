import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { envs } from './core/config/envs';

async function bootstrap() {
  const logger = new Logger('bootstrap');
  const app = await NestFactory.create(AppModule);

  const config = new DocumentBuilder()
    .setTitle('Api Documentation')
    .setDescription('The API description')
    .setVersion('1.0')
    .addTag('auth')
    .addTag('comments')
    .addTag('likes')
    .addTag('follows')
    .addBearerAuth()
    .addApiKey({ type: 'apiKey', name: 'apiKey', in: 'header' })
    .build();

  const documentFactory = () => SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('doc', app, documentFactory);

  configureApp(app);

  logger.log(`Api documentation on http://localhost:${envs.PORT}/doc`);
  const { PORT } = envs;
  await app.listen(PORT ?? 3000);
  logger.log(`Server running on http://localhost:${PORT}`);
}
bootstrap();

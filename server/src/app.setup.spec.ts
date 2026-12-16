import { INestApplication, ValidationPipe } from '@nestjs/common';
import { configureApp } from './app.setup';

describe('configureApp', () => {
  it('enables cookie parser, shutdown hooks, global prefix excluding health, and validation pipe', () => {
    const app = {
      use: jest.fn(),
      useGlobalPipes: jest.fn(),
      setGlobalPrefix: jest.fn(),
      enableShutdownHooks: jest.fn(),
    } as unknown as INestApplication;

    configureApp(app);

    expect(app.use).toHaveBeenCalledWith(expect.any(Function));
    expect(app.useGlobalPipes).toHaveBeenCalledWith(expect.any(ValidationPipe));
    expect(app.setGlobalPrefix).toHaveBeenCalledWith('api', {
      exclude: ['health'],
    });
    expect(app.enableShutdownHooks).toHaveBeenCalledTimes(1);
  });
});

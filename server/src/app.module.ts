import { Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { envs } from './core/config/envs';
import { serveStaticOptions } from './core/config/serve-static.options';
import { PrismaModule } from './core/prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { CartModule } from './modules/cart/cart.module';
import { MailModule } from './modules/mail/mail.module';
import { NewsletterModule } from './modules/newsletter/newsletter.module';
import { OrdersModule } from './modules/orders/orders.module';
import { ProductsModule } from './modules/products/products.module';

@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        ttl: envs.AUTH_THROTTLE_TTL_MS,
        limit: envs.AUTH_THROTTLE_LIMIT,
      },
    ]),
    EventEmitterModule.forRoot(),
    PrismaModule,
    MailModule.forRoot(),
    AuthModule,
    CartModule,
    NewsletterModule,
    OrdersModule,
    ProductsModule,
    ServeStaticModule.forRoot(serveStaticOptions),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

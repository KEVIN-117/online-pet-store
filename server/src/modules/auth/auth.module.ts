import { Global, Module } from '@nestjs/common';
import { PrismaModule } from '../../core/prisma/prisma.module';
import { CartModule } from '../cart/cart.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AuthDao } from './dao/auth.dao';
import { PasswordService } from './domain/password.service';
import { TokenService } from './domain/token.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { PermissionsGuard } from './guards/permissions.guard';
import { RbacCacheService } from './services/rbac-cache.service';

@Global()
@Module({
  imports: [PrismaModule, CartModule],
  controllers: [AuthController],
  providers: [
    AuthDao,
    PasswordService,
    TokenService,
    RbacCacheService,
    JwtAuthGuard,
    PermissionsGuard,
    AuthService,
  ],
  exports: [
    AuthDao,
    TokenService,
    RbacCacheService,
    JwtAuthGuard,
    PermissionsGuard,
    AuthService,
  ],
})
export class AuthModule {}

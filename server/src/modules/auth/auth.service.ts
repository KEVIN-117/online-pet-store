import {
  Injectable,
  InternalServerErrorException,
  Logger,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { envs } from '../../core/config/envs';
import { CartService } from '../cart/cart.service';
import { AuthDao, isUniqueViolationError } from './dao/auth.dao';
import {
  DUPLICATE_EMAIL_MESSAGE,
  INVALID_CREDENTIALS_MESSAGE,
  generateOpaqueRefreshToken,
  generateTokenFamilyId,
  hashRefreshToken,
  maskEmailForAudit,
} from './domain/auth.domain';
import { PasswordService } from './domain/password.service';
import { TokenService } from './domain/token.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import type {
  AuthSessionResult,
  AuthUserResponse,
} from './interfaces/auth-responses.interface';
import { mapAuthResponse, mapAuthUser } from './mappers/auth.mapper';
import { RbacCacheService } from './services/rbac-cache.service';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly authDao: AuthDao,
    private readonly passwordService: PasswordService,
    private readonly tokenService: TokenService,
    private readonly rbacCache: RbacCacheService,
    private readonly cartService: CartService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthSessionResult> {
    const existing = await this.authDao.findUserByEmail(dto.email);
    if (existing) {
      throw new UnprocessableEntityException({
        statusCode: 422,
        message: DUPLICATE_EMAIL_MESSAGE,
        errors: {
          email: [DUPLICATE_EMAIL_MESSAGE],
        },
      });
    }

    await this.authDao.ensureBaseRbacSeed();
    const customerRole = await this.authDao.findRoleBySlug(
      envs.DEFAULT_USER_ROLE_SLUG,
    );
    if (!customerRole) {
      throw new InternalServerErrorException(
        'Rol base customer no configurado.',
      );
    }

    const passwordHash = await this.passwordService.hash(dto.password);
    let createdUser: Awaited<ReturnType<AuthDao['createUserWithRole']>>;
    try {
      createdUser = await this.authDao.createUserWithRole({
        name: dto.name,
        email: dto.email,
        passwordHash,
        roleId: customerRole.id,
      });
    } catch (error) {
      if (isUniqueViolationError(error)) {
        throw new UnprocessableEntityException({
          statusCode: 422,
          message: DUPLICATE_EMAIL_MESSAGE,
          errors: {
            email: [DUPLICATE_EMAIL_MESSAGE],
          },
        });
      }
      throw error;
    }

    this.rbacCache.invalidateUser(createdUser.id);
    const context = await this.rbacCache.getUserAuthContext(createdUser.id);
    if (!context) {
      throw new InternalServerErrorException(
        'No se pudo cargar el contexto del usuario recién creado.',
      );
    }

    return this.issueSession(context, generateTokenFamilyId());
  }

  async login(
    dto: LoginDto,
    clientIp?: string,
    guestCartSessionId?: string,
  ): Promise<AuthSessionResult> {
    const user = await this.authDao.findUserByEmail(dto.email);
    const masked = maskEmailForAudit(dto.email);

    if (!user || !user.active) {
      this.logger.warn(
        `Login fallido para ${masked} desde ${clientIp ?? 'unknown'}`,
      );
      throw this.buildInvalidCredentialsError();
    }

    const validPassword = await this.passwordService.verify(
      user.passwordHash,
      dto.password,
    );
    if (!validPassword) {
      this.logger.warn(
        `Login fallido para ${masked} desde ${clientIp ?? 'unknown'}`,
      );
      throw this.buildInvalidCredentialsError();
    }

    const context = await this.rbacCache.getUserAuthContext(user.id);
    if (!context || !context.active) {
      throw this.buildInvalidCredentialsError();
    }

    if (guestCartSessionId) {
      await this.cartService.mergeGuestCartIntoUserCart(
        guestCartSessionId,
        context.id,
      );
    }

    return this.issueSession(context, generateTokenFamilyId());
  }

  async refresh(
    rawRefreshToken: string | undefined,
  ): Promise<AuthSessionResult> {
    if (!rawRefreshToken || rawRefreshToken.trim().length === 0) {
      throw new UnauthorizedException('Refresh token requerido.');
    }

    const tokenHash = hashRefreshToken(rawRefreshToken);
    const stored = await this.authDao.findRefreshTokenByHash(tokenHash);
    if (!stored) {
      throw new UnauthorizedException('Refresh token inválido.');
    }

    if (stored.revokedAt !== null) {
      // Detección de reuso de refresh token ya rotado/revocado: revocar toda la familia
      await this.authDao.revokeRefreshTokenFamily(stored.familyId);
      this.logger.warn(
        `Posible reuso de refresh_token detectado para familyId=${stored.familyId}`,
      );
      throw new UnauthorizedException('Sesión revocada por seguridad.');
    }

    if (stored.expiresAt.getTime() <= Date.now()) {
      await this.authDao.revokeRefreshTokenByHash(stored.userId, tokenHash);
      throw new UnauthorizedException('Refresh token expirado.');
    }

    const context = await this.rbacCache.getUserAuthContext(stored.userId);
    if (!context || !context.active) {
      await this.authDao.revokeAllUserRefreshTokens(stored.userId);
      throw new UnauthorizedException('Cuenta no disponible.');
    }

    const nextRawToken = generateOpaqueRefreshToken();
    const nextHash = hashRefreshToken(nextRawToken);
    const nextExpiresAt = new Date(Date.now() + envs.REFRESH_TOKEN_TTL_MS);

    const rotated = await this.authDao.rotateRefreshToken({
      oldTokenId: stored.id,
      userId: stored.userId,
      newTokenHash: nextHash,
      familyId: stored.familyId,
      expiresAt: nextExpiresAt,
    });

    if (!rotated) {
      await this.authDao.revokeRefreshTokenFamily(stored.familyId);
      this.logger.warn(
        `Posible reuso concurrente de refresh_token detectado para familyId=${stored.familyId}`,
      );
      throw new UnauthorizedException('Sesión revocada por seguridad.');
    }

    const accessToken = this.tokenService.signAccessToken({
      sub: context.id,
      permVersion: context.permissionVersion,
    });

    return {
      body: mapAuthResponse(accessToken, context),
      refreshToken: nextRawToken,
    };
  }

  async logout(userId: number, rawRefreshToken?: string): Promise<void> {
    if (rawRefreshToken && rawRefreshToken.trim().length > 0) {
      await this.authDao.revokeRefreshTokenByHash(
        userId,
        hashRefreshToken(rawRefreshToken),
      );
      return;
    }

    await this.authDao.revokeAllUserRefreshTokens(userId);
  }

  async me(userId: number): Promise<AuthUserResponse> {
    const context = await this.rbacCache.getUserAuthContext(userId);
    if (!context || !context.active) {
      throw new UnauthorizedException('Sesión inválida.');
    }
    return mapAuthUser(context);
  }

  private async issueSession(
    context: NonNullable<
      Awaited<ReturnType<RbacCacheService['getUserAuthContext']>>
    >,
    familyId: string,
  ): Promise<AuthSessionResult> {
    const rawRefreshToken = generateOpaqueRefreshToken();
    const tokenHash = hashRefreshToken(rawRefreshToken);
    const expiresAt = new Date(Date.now() + envs.REFRESH_TOKEN_TTL_MS);

    await this.authDao.createRefreshToken({
      userId: context.id,
      tokenHash,
      familyId,
      expiresAt,
    });

    const accessToken = this.tokenService.signAccessToken({
      sub: context.id,
      permVersion: context.permissionVersion,
    });

    return {
      body: mapAuthResponse(accessToken, context),
      refreshToken: rawRefreshToken,
    };
  }

  private buildInvalidCredentialsError(): UnprocessableEntityException {
    return new UnprocessableEntityException({
      statusCode: 422,
      message: INVALID_CREDENTIALS_MESSAGE,
      errors: {
        email: [INVALID_CREDENTIALS_MESSAGE],
      },
    });
  }
}

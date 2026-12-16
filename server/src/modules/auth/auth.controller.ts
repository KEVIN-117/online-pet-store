import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { Response } from 'express';
import { envs } from '../../core/config/envs';
import type { AuthenticatedRequest } from '../../core/interfaces/authenticated-request.interface';
import { ZodValidationPipe } from '../../core/pipes/zod-validation.pipe';
import { AuthService } from './auth.service';
import { LoginDto, loginSchema } from './dto/login.dto';
import { RegisterDto, registerSchema } from './dto/register.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import type {
  AuthTokenResponse,
  AuthUserResponse,
} from './interfaces/auth-responses.interface';

@Controller('v1/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(ThrottlerGuard)
  @Throttle({
    default: {
      ttl: envs.AUTH_THROTTLE_TTL_MS,
      limit: envs.AUTH_THROTTLE_LIMIT,
    },
  })
  async register(
    @Body(new ZodValidationPipe(registerSchema)) dto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthTokenResponse> {
    const result = await this.authService.register(dto);
    this.setRefreshCookie(res, result.refreshToken);
    return result.body;
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard)
  @Throttle({
    default: {
      ttl: envs.AUTH_THROTTLE_TTL_MS,
      limit: envs.AUTH_THROTTLE_LIMIT,
    },
  })
  async login(
    @Body(new ZodValidationPipe(loginSchema)) dto: LoginDto,
    @Req() req: AuthenticatedRequest,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthTokenResponse> {
    const guestCartSessionId = this.extractGuestCartSessionId(req);
    const result = await this.authService.login(
      dto,
      req.ip,
      guestCartSessionId,
    );
    this.setRefreshCookie(res, result.refreshToken);
    return result.body;
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() req: AuthenticatedRequest,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthTokenResponse> {
    const origin = req.headers?.origin;
    if (origin && !envs.CORS_ALLOWED_ORIGINS.includes(origin)) {
      throw new ForbiddenException('Origen no permitido.');
    }

    const cookies = req.cookies as Record<string, string> | undefined;
    const rawRefreshToken = cookies?.[envs.REFRESH_TOKEN_COOKIE_NAME];
    const result = await this.authService.refresh(rawRefreshToken);
    this.setRefreshCookie(res, result.refreshToken);
    return result.body;
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  async logout(
    @Req() req: AuthenticatedRequest,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    if (!req.auth) {
      throw new UnauthorizedException('Sesión requerida.');
    }
    const cookies = req.cookies as Record<string, string> | undefined;
    const rawRefreshToken = cookies?.[envs.REFRESH_TOKEN_COOKIE_NAME];
    await this.authService.logout(req.auth.userId, rawRefreshToken);
    this.clearRefreshCookie(res);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async me(@Req() req: AuthenticatedRequest): Promise<AuthUserResponse> {
    if (!req.auth) {
      throw new UnauthorizedException('Sesión requerida.');
    }
    return this.authService.me(req.auth.userId);
  }

  private extractGuestCartSessionId(
    req: AuthenticatedRequest,
  ): string | undefined {
    const headerSession = req.headers?.['x-cart-session'];
    const rawHeader = Array.isArray(headerSession)
      ? headerSession[0]
      : headerSession;
    const cookies = req.cookies as Record<string, string> | undefined;
    const rawCookie = cookies?.[envs.CART_SESSION_COOKIE_NAME];
    const normalized = (rawHeader?.trim() || rawCookie?.trim() || '').trim();
    return normalized.length > 0 ? normalized : undefined;
  }

  private setRefreshCookie(res: Response, token: string): void {
    res.cookie(envs.REFRESH_TOKEN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: envs.NODE_ENV === 'production',
      sameSite: 'lax',
      path: envs.REFRESH_TOKEN_COOKIE_PATH,
      maxAge: envs.REFRESH_TOKEN_TTL_MS,
    });
  }

  private clearRefreshCookie(res: Response): void {
    res.cookie(envs.REFRESH_TOKEN_COOKIE_NAME, '', {
      httpOnly: true,
      secure: envs.NODE_ENV === 'production',
      sameSite: 'lax',
      path: envs.REFRESH_TOKEN_COOKIE_PATH,
      maxAge: 0,
    });
  }
}

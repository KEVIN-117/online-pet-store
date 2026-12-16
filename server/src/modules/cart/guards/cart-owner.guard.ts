import {
  CanActivate,
  ExecutionContext,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { envs } from '../../../core/config/envs';
import { TokenService } from '../../auth/domain/token.service';
import {
  generateCartSessionId,
  isValidCartSessionId,
} from '../domain/cart.domain';
import type { CartRequest } from '../interfaces/cart-owner.interface';

export const REQUIRE_CART_OWNER_KEY = 'require_cart_owner';

export const RequireCartOwner = () => SetMetadata(REQUIRE_CART_OWNER_KEY, true);

@Injectable()
export class CartOwnerGuard implements CanActivate {
  constructor(
    private readonly tokenService: TokenService,
    private readonly reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<CartRequest>();
    const authHeader = request.headers?.authorization;

    if (authHeader !== undefined) {
      if (!authHeader.startsWith('Bearer ')) {
        throw new UnauthorizedException('Token inválido o expirado.');
      }
      const token = authHeader.slice('Bearer '.length).trim();
      if (!token) {
        throw new UnauthorizedException('Token inválido o expirado.');
      }
      try {
        const payload = this.tokenService.verifyAccessToken(token);
        request.cartOwner = { type: 'user', userId: payload.sub };
        return true;
      } catch {
        throw new UnauthorizedException('Token inválido o expirado.');
      }
    }

    const headerSession = request.headers?.['x-cart-session'];
    const rawHeaderSession = Array.isArray(headerSession)
      ? headerSession[0]
      : headerSession;
    const cookies = request.cookies as Record<string, string> | undefined;
    const cookieSession = cookies?.[envs.CART_SESSION_COOKIE_NAME];

    const normalizedHeader = rawHeaderSession?.trim() ?? '';
    const normalizedCookie = cookieSession?.trim() ?? '';
    const sessionId = normalizedHeader || normalizedCookie;

    if (sessionId.length > 0) {
      if (!isValidCartSessionId(sessionId)) {
        throw new UnauthorizedException('Sesión de carrito inválida.');
      }
      request.cartOwner = { type: 'guest', sessionId, isNewSession: false };
      return true;
    }

    const requireExisting = this.reflector.getAllAndOverride<boolean>(
      REQUIRE_CART_OWNER_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (requireExisting) {
      throw new UnauthorizedException('Sesión de carrito requerida.');
    }

    request.cartOwner = {
      type: 'guest',
      sessionId: generateCartSessionId(),
      isNewSession: true,
    };
    return true;
  }
}

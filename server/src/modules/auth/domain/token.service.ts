import { Inject, Injectable, Optional } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { envs } from '../../../core/config/envs';

export const JWT_SECRET_TOKEN = 'JWT_SECRET_TOKEN';

export interface AccessTokenPayload {
  sub: number;
  permVersion: number;
  iat: number;
  exp: number;
}

@Injectable()
export class TokenService {
  private readonly secret: string;

  constructor(@Optional() @Inject(JWT_SECRET_TOKEN) secret?: string) {
    this.secret = secret ?? envs.TOKEN_SECRET;
  }

  private getSigningSecret(): string {
    const value = this.secret?.trim();
    if (!value) {
      throw new Error('TOKEN_SECRET must be configured with a non-empty value');
    }
    return value;
  }

  signAccessToken(input: { sub: number; permVersion: number }): string {
    return jwt.sign(
      { permVersion: input.permVersion },
      this.getSigningSecret(),
      {
        subject: String(input.sub),
        expiresIn: envs.ACCESS_TOKEN_TTL_SECONDS,
        algorithm: 'HS256',
      },
    );
  }

  verifyAccessToken(token: string): AccessTokenPayload {
    const decoded = jwt.verify(token, this.getSigningSecret(), {
      algorithms: ['HS256'],
    });

    if (typeof decoded !== 'object' || decoded === null) {
      throw new Error('Invalid token payload');
    }

    const sub = Number(decoded.sub);
    const permVersion = Number(
      (decoded as jwt.JwtPayload & { permVersion?: unknown }).permVersion,
    );

    if (
      !Number.isInteger(sub) ||
      sub <= 0 ||
      !Number.isInteger(permVersion) ||
      permVersion <= 0 ||
      typeof decoded.iat !== 'number' ||
      typeof decoded.exp !== 'number'
    ) {
      throw new Error('Malformed token claims');
    }

    return {
      sub,
      permVersion,
      iat: decoded.iat,
      exp: decoded.exp,
    };
  }
}

import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';
import { envs } from '../../../core/config/envs';

@Injectable()
export class PasswordService {
  async hash(plainPassword: string): Promise<string> {
    return argon2.hash(plainPassword, {
      type: argon2.argon2id,
      memoryCost: envs.ARGON2_MEMORY_COST,
      timeCost: envs.ARGON2_TIME_COST,
      parallelism: envs.ARGON2_PARALLELISM,
      raw: false,
    });
  }

  async verify(hash: string, plainPassword: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, plainPassword);
    } catch {
      return false;
    }
  }
}

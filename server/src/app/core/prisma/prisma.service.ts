import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { db } from '../../../prisma/db';

@Injectable()
export class PrismaService implements OnModuleDestroy {
  readonly client = db;

  get orm() {
    return this.client.orm;
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.close();
  }
}

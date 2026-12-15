import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { createDb } from '../../prisma/db';

@Injectable()
export class PrismaService implements OnModuleDestroy {
  readonly client = createDb();

  get orm() {
    return this.client.orm;
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.close();
  }
}

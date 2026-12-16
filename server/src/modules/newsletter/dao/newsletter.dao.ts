import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../core/prisma/prisma.service';
import type { NewsletterSubscriptionRecord } from '../interfaces/newsletter.interface';

function toDate(value: unknown): Date {
  return value instanceof Date ? value : new Date(String(value));
}

@Injectable()
export class NewsletterDao {
  constructor(private readonly prisma: PrismaService) {}

  async findByEmail(
    email: string,
  ): Promise<NewsletterSubscriptionRecord | null> {
    const row = await this.prisma.orm.public.NewsletterSubscription.where({
      email,
    }).first();
    if (!row) {
      return null;
    }
    return {
      id: row.id,
      email: row.email,
      subscribedAt: toDate(row.subscribedAt),
    };
  }

  async create(email: string): Promise<NewsletterSubscriptionRecord> {
    const created = await this.prisma.orm.public.NewsletterSubscription.create({
      email,
    });
    return {
      id: created.id,
      email: created.email,
      subscribedAt: toDate(created.subscribedAt),
    };
  }
}

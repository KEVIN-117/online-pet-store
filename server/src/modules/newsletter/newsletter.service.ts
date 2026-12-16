import {
  Injectable,
  Logger,
  UnprocessableEntityException,
} from '@nestjs/common';
import { isUniqueViolationError } from '../auth/dao/auth.dao';
import { NewsletterDao } from './dao/newsletter.dao';
import {
  DUPLICATE_NEWSLETTER_EMAIL_MESSAGE,
  maskNewsletterEmail,
} from './domain/newsletter.domain';
import type { SubscribeNewsletterDto } from './dto/subscribe-newsletter.dto';
import type { NewsletterSubscribeResponse } from './interfaces/newsletter.interface';

@Injectable()
export class NewsletterService {
  private readonly logger = new Logger(NewsletterService.name);

  constructor(private readonly newsletterDao: NewsletterDao) {}

  async subscribe(
    dto: SubscribeNewsletterDto,
  ): Promise<NewsletterSubscribeResponse> {
    const existing = await this.newsletterDao.findByEmail(dto.email);
    if (existing) {
      this.throwDuplicateEmail();
    }

    let created: Awaited<ReturnType<NewsletterDao['create']>>;
    try {
      created = await this.newsletterDao.create(dto.email);
    } catch (error) {
      if (isUniqueViolationError(error)) {
        this.throwDuplicateEmail();
      }
      throw error;
    }

    this.logger.log(
      `Suscripción al newsletter registrada subscriptionId=${created.id} email=${maskNewsletterEmail(created.email)}`,
    );

    return {
      email: created.email,
      subscribedAt: created.subscribedAt.toISOString(),
    };
  }

  private throwDuplicateEmail(): never {
    throw new UnprocessableEntityException({
      statusCode: 422,
      message: DUPLICATE_NEWSLETTER_EMAIL_MESSAGE,
      errors: {
        email: [DUPLICATE_NEWSLETTER_EMAIL_MESSAGE],
      },
    });
  }
}

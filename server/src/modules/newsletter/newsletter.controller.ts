import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { envs } from '../../core/config/envs';
import { ZodValidationPipe } from '../../core/pipes/zod-validation.pipe';
import {
  SubscribeNewsletterDto,
  subscribeNewsletterSchema,
} from './dto/subscribe-newsletter.dto';
import type { NewsletterSubscribeResponse } from './interfaces/newsletter.interface';
import { NewsletterService } from './newsletter.service';

@ApiTags('Newsletter')
@Controller('v1/newsletter')
export class NewsletterController {
  constructor(private readonly newsletterService: NewsletterService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(ThrottlerGuard)
  @Throttle({
    default: {
      ttl: envs.AUTH_THROTTLE_TTL_MS,
      limit: envs.AUTH_THROTTLE_LIMIT,
    },
  })
  async subscribe(
    @Body(new ZodValidationPipe(subscribeNewsletterSchema))
    dto: SubscribeNewsletterDto,
  ): Promise<NewsletterSubscribeResponse> {
    return this.newsletterService.subscribe(dto);
  }
}

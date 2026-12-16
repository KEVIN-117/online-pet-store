import { Module } from '@nestjs/common';
import { PrismaModule } from '../../core/prisma/prisma.module';
import { NewsletterDao } from './dao/newsletter.dao';
import { NewsletterController } from './newsletter.controller';
import { NewsletterService } from './newsletter.service';

@Module({
  imports: [PrismaModule],
  controllers: [NewsletterController],
  providers: [NewsletterDao, NewsletterService],
  exports: [NewsletterDao, NewsletterService],
})
export class NewsletterModule {}

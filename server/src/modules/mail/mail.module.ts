import { BullModule, getQueueToken } from '@nestjs/bullmq';
import { DynamicModule, Global, Module } from '@nestjs/common';
import { envs } from '../../core/config/envs';
import type {
  EnqueuedMailJob,
  MailQueueLike,
  OrderConfirmationMailJob,
} from './interfaces/mail.interface';
import { ORDER_EMAIL_QUEUE } from './mail.constants';
import { MailService } from './mail.service';

export function createInMemoryMailQueue(): MailQueueLike {
  const jobs: EnqueuedMailJob[] = [];
  return {
    async add(
      name: string,
      data: OrderConfirmationMailJob,
      opts?: Record<string, unknown>,
    ) {
      const job: EnqueuedMailJob = { name, data, opts };
      jobs.push(job);
      return { id: String(opts?.jobId ?? jobs.length), ...job };
    },
    getJobs() {
      return [...jobs];
    },
    clear() {
      jobs.length = 0;
    },
  };
}

@Global()
@Module({})
export class MailModule {
  static forRoot(): DynamicModule {
    if (envs.BULLMQ_ENABLED) {
      return {
        module: MailModule,
        imports: [
          BullModule.forRoot({
            connection: {
              host: envs.REDIS_HOST,
              port: envs.REDIS_PORT,
              password: envs.REDIS_PASSWORD || undefined,
              maxRetriesPerRequest: null,
            },
          }),
          BullModule.registerQueue({ name: ORDER_EMAIL_QUEUE }),
        ],
        providers: [MailService],
        exports: [MailService, BullModule],
      };
    }

    const queueToken = getQueueToken(ORDER_EMAIL_QUEUE);
    return {
      module: MailModule,
      providers: [
        MailService,
        {
          provide: queueToken,
          useFactory: () => createInMemoryMailQueue(),
        },
      ],
      exports: [MailService, queueToken],
    };
  }
}

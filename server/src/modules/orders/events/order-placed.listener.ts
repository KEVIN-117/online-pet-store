import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { envs } from '../../../core/config/envs';
import type {
  MailQueueLike,
  OrderPlacedEventPayload,
} from '../../mail/interfaces/mail.interface';
import {
  ORDER_EMAIL_QUEUE,
  ORDER_PLACED_EVENT,
  SEND_ORDER_CONFIRMATION_JOB,
} from '../../mail/mail.constants';

@Injectable()
export class OrderPlacedListener {
  private readonly logger = new Logger(OrderPlacedListener.name);

  constructor(
    @InjectQueue(ORDER_EMAIL_QUEUE)
    private readonly mailQueue: MailQueueLike,
  ) {}

  @OnEvent(ORDER_PLACED_EVENT)
  async handleOrderPlaced(payload: OrderPlacedEventPayload): Promise<void> {
    const jobId = `order-confirmation-${payload.orderId}`;

    try {
      await this.mailQueue.add(SEND_ORDER_CONFIRMATION_JOB, payload, {
        jobId,
        attempts: envs.ORDER_MAIL_MAX_ATTEMPTS,
        backoff: {
          type: 'exponential',
          delay: envs.ORDER_MAIL_BACKOFF_MS,
        },
        removeOnComplete: true,
        removeOnFail: false,
      });

      this.logger.log(
        `Correo de confirmación encolado orderId=${payload.orderId} orderNumber=${payload.orderNumber} jobId=${jobId}`,
      );
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'unknown_error';
      this.logger.error(
        `No se pudo encolar el correo de confirmación orderId=${payload.orderId} orderNumber=${payload.orderNumber} reason=${reason}`,
      );
    }
  }
}

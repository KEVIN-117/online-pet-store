import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import { renderOrderConfirmationEmail } from '../../mail/domain/order-confirmation-email.template';
import type { OrderConfirmationMailJob } from '../../mail/interfaces/mail.interface';
import { ORDER_EMAIL_QUEUE } from '../../mail/mail.constants';
import { MailService } from '../../mail/mail.service';

@Processor(ORDER_EMAIL_QUEUE)
export class OrderConfirmationMailProcessor extends WorkerHost {
  private readonly logger = new Logger(OrderConfirmationMailProcessor.name);

  constructor(private readonly mailService: MailService) {
    super();
  }

  async process(job: Job<OrderConfirmationMailJob>): Promise<void> {
    const payload = job.data;
    const rendered = renderOrderConfirmationEmail(payload);

    const result = await this.mailService.sendMail({
      to: payload.customerEmail,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
    });

    this.logger.log(
      `Correo de confirmación enviado orderId=${payload.orderId} orderNumber=${payload.orderNumber} jobId=${String(job.id ?? '')} messageId=${result.messageId}`,
    );
  }
}

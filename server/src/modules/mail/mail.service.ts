import { Injectable } from '@nestjs/common';
import nodemailer, { type Transporter } from 'nodemailer';
import { envs } from '../../core/config/envs';
import type { MailMessage, MailSendResult } from './interfaces/mail.interface';

@Injectable()
export class MailService {
  private readonly transporter: Transporter;

  constructor() {
    if (envs.MAIL_TRANSPORT === 'smtp') {
      this.transporter = nodemailer.createTransport({
        host: envs.SMTP_HOST,
        port: envs.SMTP_PORT,
        secure: envs.SMTP_SECURE,
        auth:
          envs.SMTP_USER.length > 0
            ? {
                user: envs.SMTP_USER,
                pass: envs.SMTP_PASS,
              }
            : undefined,
      });
    } else {
      this.transporter = nodemailer.createTransport({
        jsonTransport: true,
      });
    }
  }

  async sendMail(message: MailMessage): Promise<MailSendResult> {
    const info = await this.transporter.sendMail({
      from: envs.MAIL_FROM,
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });

    return {
      messageId: String(info.messageId ?? ''),
    };
  }
}

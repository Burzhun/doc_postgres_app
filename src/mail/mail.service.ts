import { Inject, Injectable, Logger } from '@nestjs/common';
import nodemailer from 'nodemailer';
import Mail from 'nodemailer/lib/mailer';

import { IMailTransportOptions } from './interfaces/async-options.interface';
import { MAIL_MODULE_OPTIONS } from './mail.constants';

@Injectable()
export class MailService {
  logger = new Logger(MailService.name);
  transporter: nodemailer.Transporter;
  sender: string;

  constructor(@Inject(MAIL_MODULE_OPTIONS) options: IMailTransportOptions) {
    this.sender = `Эффектум КЭДО${options.user}`;
    this.transporter = nodemailer.createTransport({
      service: 'yandex',
      auth: {
        user: options.user,
        pass: options.pass,
      },
    });
  }

  async sendMail(options: Omit<Mail.Options, 'from'>) {
    try {
      const result = await this.transporter.sendMail({
        ...options,
        from: this.sender,
      });

      return result;
    } catch (e) {
      this.logger.error(`Ошибка при отправке email [${options.subject}] на адрес ${options.to}`, e);
      return null;
    }
  }
}

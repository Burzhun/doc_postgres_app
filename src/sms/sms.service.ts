import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { AxiosRequestConfig, AxiosResponse } from 'axios';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class SmsService {
  logger = new Logger(SmsService.name);
  retryAttempts = 5;

  constructor(private readonly httpTransport: HttpService) {}

  private delay(delay: number) {
    return new Promise((resolve) => setTimeout(resolve, delay));
  }

  private async request<T>(config: AxiosRequestConfig) {
    try {
      let res: AxiosResponse<T> | null = null;

      for (let retryAttempt = 0; retryAttempt <= this.retryAttempts; retryAttempt++) {
        try {
          res = await firstValueFrom(this.httpTransport.request<T>(config));
          break;
        } catch (err) {
          if (retryAttempt < this.retryAttempts) {
            await this.delay(Math.pow(2, retryAttempt + 1) * 100);
            this.logger.warn(`Retrying request to ${config.url}, attempt ${retryAttempt + 1}`);
            continue;
          } else {
            throw err;
          }
        }
      }

      if (!res) throw new Error();

      return res;
    } catch (error) {
      throw error;
    }
  }

  async sendSMS(to: string, txt: string) {
    try {
      await this.request({
        url: '/sms/send',
        method: 'POST',
        data: {
          to: to.replace('+', ''),
          txt,
        },
      });
      this.logger.log(`Сообщение "${txt}" отправлено на номер ${to}`);
    } catch (e) {
      this.logger.error(e);
    }
  }
}

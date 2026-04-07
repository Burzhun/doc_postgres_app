import { HttpModuleOptions } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';

export const getSmsConfig = (configService: ConfigService): HttpModuleOptions => ({
  baseURL: 'https://api3.greensms.ru',
  params: {
    user: configService.get('SMS_SERVICE_LOGIN') as string,
    pass: configService.get('SMS_SERVICE_PASSWORD') as string,
    from: configService.get('SMS_SERVICE_SENDER') as string,
  },
});

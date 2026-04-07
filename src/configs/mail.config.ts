import { ConfigService } from '@nestjs/config';

import { IMailTransportOptions } from '../mail/interfaces/async-options.interface';

export const getMailConfig = (configService: ConfigService): IMailTransportOptions => ({
  user: configService.get('MAIL_SERVICE_LOGIN')!,
  pass: configService.get('MAIL_SERVICE_PASSWORD')!,
});

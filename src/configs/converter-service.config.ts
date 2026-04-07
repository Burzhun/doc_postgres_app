import { ConfigService } from '@nestjs/config';
import { ClientProviderOptions, Transport } from '@nestjs/microservices';

import { CONVERTER_SERVICE } from '../shared/constants/services';

export const getConverterServiceOptions = (
  configService: ConfigService,
): ClientProviderOptions => ({
  name: CONVERTER_SERVICE,
  transport: Transport.TCP,
  options: {
    host: configService.get('CONVERTER_SERVICE_HOST') as string,
    port: configService.get('CONVERTER_SERVICE_PORT') as number,
  },
});

import { HttpModuleOptions } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';

export const get1cConfigOptions = (configService: ConfigService): HttpModuleOptions => ({
  baseURL: configService.get('API_1C_BASE_URL'),
});

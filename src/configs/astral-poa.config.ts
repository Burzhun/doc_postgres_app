import { HttpModuleOptions } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';

export const getAstralPlatformApiConfig = (configService: ConfigService): HttpModuleOptions => ({
  baseURL: configService.get('ASTRAL_POAS_BASE_URL'),
  timeout: 0,
  headers: {
    Authorization: configService.get('ASTRAL_POAS_API_KEY'),
  },
});

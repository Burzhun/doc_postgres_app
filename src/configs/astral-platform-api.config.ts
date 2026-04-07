import { HttpModuleOptions } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';

export const getAstralPlatformApiConfig = (configService: ConfigService): HttpModuleOptions => ({
  baseURL: configService.get('ASTRAL_PLATFORM_BASE_URL'),
  timeout: 0,
  headers: {
    'X-API-Key': configService.get('ASTRAL_PLATFORM_API_KEY'),
  },
});

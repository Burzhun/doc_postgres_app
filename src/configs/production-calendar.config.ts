import { HttpModuleOptions } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';

export const getProductionCalendarApiConfig = (configService: ConfigService): HttpModuleOptions => {
  const production_calendar_key = configService.get('PRODUCTION_CALENDAR_KEY');
  return {
    baseURL: `https://www.production-calendar.ru/get-period/${production_calendar_key}`,
    timeout: 0,
  };
};

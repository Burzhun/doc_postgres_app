import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { getProductionCalendarApiConfig } from 'src/configs/production-calendar.config';

import { ProductionCalendarDayEntity } from './entities/production-calendar-day.entity';
import { ProductionCalendarsController } from './production-calendars.controller';
import { ProductionCalendarService } from './production-calendars.service';

@Module({
  imports: [
    HttpModule.registerAsync({
      inject: [ConfigService],
      useFactory: getProductionCalendarApiConfig,
    }),
    TypeOrmModule.forFeature([ProductionCalendarDayEntity]),
  ],
  providers: [ProductionCalendarService],
  exports: [ProductionCalendarService],
  controllers: [ProductionCalendarsController],
})
export class ProductionCalendarModule {}

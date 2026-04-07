import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { MailModule } from '../../mail/mail.module';
import { ProductionCalendarModule } from '../production-calendars/production-calendars.module';

import { RouteEntity } from './entities/route.entity';
import { StageEntity } from './entities/stage.entity';
import { RoutesController } from './routes.controller';
import { RoutesService } from './routes.service';
import { StageDeadlineCronService } from './stage-deadline-cron.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([RouteEntity, StageEntity]),
    MailModule,
    ProductionCalendarModule,
  ],
  providers: [RoutesService, StageDeadlineCronService],
  controllers: [RoutesController],
  exports: [RoutesService],
})
export class RoutesModule {}

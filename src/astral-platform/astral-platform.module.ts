import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { getAstralPlatformApiConfig } from '../configs/astral-platform-api.config';
import { FilesModule } from '../files/files.module';

import { AstralApiService } from './astral-api.service';
import { AstralEventsService } from './astral-events.service';
import { AstralEventsErrorsListener } from './astral-events-errors-listener.service';
import { AstralFilesController } from './astral-files.controller';
import { AstralFilesService } from './astral-files.service';

@Module({
  imports: [
    HttpModule.registerAsync({
      inject: [ConfigService],
      useFactory: getAstralPlatformApiConfig,
    }),
    FilesModule,
  ],
  providers: [
    AstralApiService,
    AstralEventsService,
    AstralEventsErrorsListener,
    AstralFilesService,
  ],
  controllers: [AstralFilesController],
  exports: [AstralEventsService, AstralFilesService],
})
export class AstralPlatformModule {}

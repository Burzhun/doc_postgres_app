import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { LegalModule } from '../../legal/legal.module';

import { QesEntity } from './entities/qes.entity';
import { SesEntity } from './entities/ses.entity';
import { QesService } from './qes.service';
import { SesService } from './ses.service';

@Module({
  imports: [TypeOrmModule.forFeature([SesEntity, QesEntity]), LegalModule],
  providers: [SesService, QesService],
  controllers: [],
  exports: [SesService, QesService],
})
export class SignaturesModule {}

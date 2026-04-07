import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SpaceEntity } from '../spaces/entities/space.entity';

import { PositionEntity } from './entities/position.entity';
import { PositionsController } from './positions.controller';
import { PositionsService } from './positions.service';

@Module({
  imports: [TypeOrmModule.forFeature([PositionEntity, SpaceEntity])],
  providers: [PositionsService],
  controllers: [PositionsController],
})
export class PositionsModule {}

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { RelationEntity } from './entities/relations.entity';
import { RelationsController } from './relations.controller';
import { RelationsService } from './relations.service';

@Module({
  imports: [TypeOrmModule.forFeature([RelationEntity])],
  providers: [RelationsService],
  controllers: [RelationsController],
  exports: [RelationsService],
})
export class RelationsModule {}

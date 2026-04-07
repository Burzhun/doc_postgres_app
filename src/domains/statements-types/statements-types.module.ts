import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FileEntity } from 'src/files/entities/file.entity';

import { StatementTypeEntity } from './entities/statement-type.entity';
import { StatementsTypesController } from './statements-types.controller';
import { StatementsTypesService } from './statements-types.service';

@Module({
  imports: [TypeOrmModule.forFeature([StatementTypeEntity, FileEntity])],
  controllers: [StatementsTypesController],
  providers: [StatementsTypesService],
})
export class StatementsTypesModule {}

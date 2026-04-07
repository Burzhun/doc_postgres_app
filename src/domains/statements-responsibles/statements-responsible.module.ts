import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { StatementResponsibleEntity } from './entities/statement-responsible.entity';
import { StatementsResponsibleController } from './statements-responsible.controller';
import { StatementsResponsibleService } from './statements-responsible.service';

@Module({
  imports: [TypeOrmModule.forFeature([StatementResponsibleEntity])],
  controllers: [StatementsResponsibleController],
  providers: [StatementsResponsibleService],
})
export class StatementsResponsibleModule {}

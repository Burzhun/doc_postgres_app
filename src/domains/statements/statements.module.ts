import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FilesModule } from 'src/files/files.module';
import { PdfModule } from 'src/pdf/pdf.module';
import { TemplaterModule } from 'src/templater/templater.module';

import { NqesModule } from '../nqes/nqes.module';
import { RelationsModule } from '../relations/relations.module';
import { RoutesModule } from '../routes/routes.module';
import { SignaturesModule } from '../signatures/signatures.module';
import { StatementResponsibleEntity } from '../statements-responsibles/entities/statement-responsible.entity';
import { StatementTypeEntity } from '../statements-types/entities/statement-type.entity';

import { StatementEntity } from './entities/statement.entity';
import { StatementAnswerEntity } from './entities/statement-answer.entity';
import { StatementRequestEntity } from './entities/statement-request.entity';
import { StatementsController } from './statements.controller';
import { StatementsService } from './statements.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      StatementEntity,
      StatementTypeEntity,
      StatementRequestEntity,
      StatementAnswerEntity,
      StatementResponsibleEntity,
    ]),
    SignaturesModule,
    PdfModule,
    RoutesModule,
    FilesModule,
    forwardRef(() => NqesModule),
    TemplaterModule,
    RelationsModule,
  ],
  controllers: [StatementsController],
  providers: [StatementsService],
  exports: [StatementsService],
})
export class StatementsModule {}

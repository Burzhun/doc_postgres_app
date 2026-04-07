import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AstralPlatformModule } from '../../astral-platform/astral-platform.module';
import { FilesModule } from '../../files/files.module';
import { LegalModule } from '../../legal/legal.module';
import { MailModule } from '../../mail/mail.module';
import { PdfModule } from '../../pdf/pdf.module';
import { ApplicationsModule } from '../applications/applications.module';
import { DocumentsModule } from '../documents/documents.module';
import { CandidateEntity } from '../hiring/process/entities/candidate.entity';
import { PersonEntity } from '../people/entities/person.entity';
import { RoutesModule } from '../routes/routes.module';
import { StatementAnswerEntity } from '../statements/entities/statement-answer.entity';
import { StatementRequestEntity } from '../statements/entities/statement-request.entity';
import { StatementsModule } from '../statements/statements.module';

import { NqesCertificateEntity } from './entities/nqes-certificate.entity';
import { NqesRegisterRequestEntity } from './entities/nqes-register-request.entity';
import { GlobalNqesController } from './global-nqes.controller';
import { NqesController } from './nqes.controller';
import { NqesListener } from './nqes.listener';
import { NqesService } from './nqes.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PersonEntity,
      CandidateEntity,
      NqesRegisterRequestEntity,
      NqesCertificateEntity,
      StatementAnswerEntity,
      StatementRequestEntity,
    ]),
    AstralPlatformModule,
    MailModule,
    FilesModule,
    LegalModule,
    RoutesModule,
    PdfModule,
    forwardRef(() => ApplicationsModule),
    forwardRef(() => DocumentsModule),
    forwardRef(() => StatementsModule),
  ],
  providers: [NqesService, NqesListener],
  controllers: [NqesController, GlobalNqesController],
  exports: [NqesService],
})
export class NqesModule {}

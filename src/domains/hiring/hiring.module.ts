import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { FilesModule } from '../../files/files.module';
import { MailModule } from '../../mail/mail.module';
import { PdfModule } from '../../pdf/pdf.module';
import { SmsModule } from '../../sms/sms.module';
import { DocumentEntity } from '../documents/entities/document.entity';
import { InvitationEntity } from '../invitations/entities/invitation.entity';
import { InvitationsService } from '../invitations/invitations.service';
import { PersonalDocumentTypeEntity } from '../personal-documents-types/entities/personal-documents-type.entity';
import { SignaturesModule } from '../signatures/signatures.module';

import { CandidateEntity } from './process/entities/candidate.entity';
import { HiringProcessEntity } from './process/entities/hiring-process.entity';
import { HiringInvitationsController } from './process/hiring-invitations.controller';
import { HiringProcessController } from './process/hiring-process.controller';
import { HiringProcessService } from './process/hiring-process.service';
import { HiringDocumentsListEntity } from './settings/entities/hiring-documents-list.entity';
import { HiringRegulationsListEntity } from './settings/entities/hiring-regulations-list.entity';
import { HiringDocumentsListController } from './settings/hiring-documents-lists.controller';
import { HiringDocumentsListService } from './settings/hiring-documents-lists.service';
import { HiringRegulationsListController } from './settings/hiring-regulations-lists.controller';
import { HiringRegulationsListService } from './settings/hiring-regulations-lists.service';

@Module({
  imports: [
    SmsModule,
    MailModule,
    FilesModule,
    SignaturesModule,
    PdfModule,
    TypeOrmModule.forFeature([
      HiringDocumentsListEntity,
      HiringRegulationsListEntity,
      PersonalDocumentTypeEntity,
      HiringProcessEntity,
      DocumentEntity,
      InvitationEntity,
      CandidateEntity,
    ]),
  ],
  providers: [
    HiringDocumentsListService,
    HiringRegulationsListService,
    HiringProcessService,
    InvitationsService,
  ],
  controllers: [
    HiringDocumentsListController,
    HiringRegulationsListController,
    HiringProcessController,
    HiringInvitationsController,
  ],
  exports: [],
})
export class HiringModule {}

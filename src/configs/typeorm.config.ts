import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm/dist/interfaces/typeorm-options.interface';
import { TelegramChatEntity } from 'src/telegram/entities/telegram.entity';

import { SessionEntity } from '../auth/entities/session.entity';
import { AbsenceEntity } from '../domains/absences/entities/absence.entity';
import { ApplicationEntity } from '../domains/applications/entities/application.entity';
import { ApplicationTypeEntity } from '../domains/applications-types/entities/application-type.entity';
import { ApplicationTypeOrganizationEntity } from '../domains/applications-types/entities/application-type-organization.entity';
import { BillingStatementEntity } from '../domains/billing-statements/entities/billing-statement.entity';
import { CommentEntity } from '../domains/comments/entities/comment.entity';
import { DepartmentEntity } from '../domains/departments/entities/department.entity';
import { DocsFolderEntity } from '../domains/docs-folders/entities/docs-folder.entity';
import { DocumentEntity } from '../domains/documents/entities/document.entity';
import { DocumentsGroupEntity } from '../domains/documents/entities/documents-group.entity';
import { DocumentTypeEntity } from '../domains/documents-types/entities/document-type.entity';
import { EmployeeEntity } from '../domains/employees/entities/employee.entity';
import { CandidateEntity } from '../domains/hiring/process/entities/candidate.entity';
import { HiringProcessEntity } from '../domains/hiring/process/entities/hiring-process.entity';
import { HiringProcessPersonalDocumentEntity } from '../domains/hiring/process/entities/hiring-process-personal-document.entity';
import { HiringProcessRegulationEntity } from '../domains/hiring/process/entities/hiring-process-regulation.entity';
import { HiringDocumentsListEntity } from '../domains/hiring/settings/entities/hiring-documents-list.entity';
import { HiringRegulationsListEntity } from '../domains/hiring/settings/entities/hiring-regulations-list.entity';
import { InvitationEntity } from '../domains/invitations/entities/invitation.entity';
import { MintrudDocumentTypeEntity } from '../domains/mintrud-documents-types/entities/mintrud-document-type.entity';
import { NqesCertificateEntity } from '../domains/nqes/entities/nqes-certificate.entity';
import { NqesRegisterRequestEntity } from '../domains/nqes/entities/nqes-register-request.entity';
import { NqesSignProcessEntity } from '../domains/nqes/entities/nqes-sign-process.entity';
import { NqesSignatureEntity } from '../domains/nqes/entities/nqes-signature.entity';
import { OrganizationEntity } from '../domains/organizations/entities/organization.entity';
import { OrganizationSignerEntity } from '../domains/organizations/entities/organization-signer.entity';
import { PersonEntity } from '../domains/people/entities/person.entity';
import { PersonalDocumentTypeEntity } from '../domains/personal-documents-types/entities/personal-documents-type.entity';
import { PoaEntity } from '../domains/poas/entities/poa.entity';
import { PositionEntity } from '../domains/positions/entities/position.entity';
import { ProductionCalendarDayEntity } from '../domains/production-calendars/entities/production-calendar-day.entity';
import { RelationEntity } from '../domains/relations/entities/relations.entity';
import { ReviewEntity } from '../domains/reviews/entities/review.entity';
import { ParticipantEntity } from '../domains/routes/entities/participant.entity';
import { RouteEntity } from '../domains/routes/entities/route.entity';
import { StageEntity } from '../domains/routes/entities/stage.entity';
import { RouteTemplateEntity } from '../domains/routes-templates/entities/route-template.entity';
import { StageTemplateEntity } from '../domains/routes-templates/entities/stage-template.entity';
import { QesEntity } from '../domains/signatures/entities/qes.entity';
import { SesEntity } from '../domains/signatures/entities/ses.entity';
import { SpaceEntity } from '../domains/spaces/entities/space.entity';
import { SystemTemplatesSettingsEntity } from '../domains/spaces/entities/system-templates-settings.entity';
import { StatementEntity } from '../domains/statements/entities/statement.entity';
import { StatementAnswerEntity } from '../domains/statements/entities/statement-answer.entity';
import { StatementRequestEntity } from '../domains/statements/entities/statement-request.entity';
import { StatementResponsibleEntity } from '../domains/statements-responsibles/entities/statement-responsible.entity';
import { StatementTypeEntity } from '../domains/statements-types/entities/statement-type.entity';
import { SubstitutorEntity } from '../domains/substitutors/entities/substitutor.entity';
import { TemplateFieldEntity } from '../domains/template-fields/entities/template-field.entity';
import { ChangePasswordToken } from '../domains/users/entities/password-token.entity';
import { UserEntity } from '../domains/users/entities/user.entity';
import { FileEntity } from '../files/entities/file.entity';
import { IntegrationEntity } from '../integrations/sync-1c/entities/integration.entity';
import { Sync1cEventEntity } from '../integrations/sync-1c/entities/sync-1c-event.entity';

export const getTypeORMConfig = (configService: ConfigService): TypeOrmModuleOptions => {
  const host = configService.get('DB_HOST');
  const username = configService.get('DB_USER');
  const password = configService.get('DB_PASSWORD');
  const database = configService.get('DB_NAME');

  return {
    type: 'postgres',
    host,
    username,
    password,
    database,
    entities: [
      SessionEntity,
      SpaceEntity,
      PersonEntity,
      SubstitutorEntity,
      UserEntity,
      InvitationEntity,
      OrganizationEntity,
      DepartmentEntity,
      PositionEntity,
      EmployeeEntity,
      FileEntity,
      MintrudDocumentTypeEntity,
      DocumentTypeEntity,
      DocumentsGroupEntity,
      DocumentEntity,
      ApplicationTypeEntity,
      ApplicationEntity,
      CommentEntity,
      RouteTemplateEntity,
      StageTemplateEntity,
      RouteEntity,
      StageEntity,
      ParticipantEntity,
      SesEntity,
      QesEntity,
      NqesRegisterRequestEntity,
      NqesCertificateEntity,
      NqesSignatureEntity,
      IntegrationEntity,
      Sync1cEventEntity,
      PoaEntity,
      NqesSignProcessEntity,
      ApplicationTypeOrganizationEntity,
      TemplateFieldEntity,
      ChangePasswordToken,
      OrganizationSignerEntity,
      SystemTemplatesSettingsEntity,
      ProductionCalendarDayEntity,
      BillingStatementEntity,
      TelegramChatEntity,
      StatementTypeEntity,
      StatementEntity,
      StatementAnswerEntity,
      StatementRequestEntity,
      StatementResponsibleEntity,
      PersonalDocumentTypeEntity,
      HiringDocumentsListEntity,
      HiringRegulationsListEntity,
      CandidateEntity,
      HiringProcessEntity,
      HiringProcessPersonalDocumentEntity,
      HiringProcessRegulationEntity,
      RelationEntity,
      ReviewEntity,
      AbsenceEntity,
      DocsFolderEntity,
    ],
    logging: false,
    synchronize: false,
  };
};

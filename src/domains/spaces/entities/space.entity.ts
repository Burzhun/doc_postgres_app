import { Column, Entity, OneToMany, OneToOne } from 'typeorm';

import { IntegrationEntity } from '../../../integrations/sync-1c/entities/integration.entity';
import { Sync1cEventEntity } from '../../../integrations/sync-1c/entities/sync-1c-event.entity';
import { BaseDbEntity } from '../../../shared/db/base.entity';
import { ApplicationEntity } from '../../applications/entities/application.entity';
import { ApplicationTypeEntity } from '../../applications-types/entities/application-type.entity';
import { BillingStatementEntity } from '../../billing-statements/entities/billing-statement.entity';
import { DocumentEntity } from '../../documents/entities/document.entity';
import { DocumentTypeEntity } from '../../documents-types/entities/document-type.entity';
import { HiringDocumentsListEntity } from '../../hiring/settings/entities/hiring-documents-list.entity';
import { HiringRegulationsListEntity } from '../../hiring/settings/entities/hiring-regulations-list.entity';
import { NqesCertificateEntity } from '../../nqes/entities/nqes-certificate.entity';
import { NqesRegisterRequestEntity } from '../../nqes/entities/nqes-register-request.entity';
import { NqesSignProcessEntity } from '../../nqes/entities/nqes-sign-process.entity';
import { OrganizationEntity } from '../../organizations/entities/organization.entity';
import { PersonEntity } from '../../people/entities/person.entity';
import { PoaEntity } from '../../poas/entities/poa.entity';
import { PositionEntity } from '../../positions/entities/position.entity';
import { RouteTemplateEntity } from '../../routes-templates/entities/route-template.entity';
import { StatementResponsibleEntity } from '../../statements-responsibles/entities/statement-responsible.entity';
import { UserEntity } from '../../users/entities/user.entity';

@Entity({ name: 'spaces' })
export class SpaceEntity extends BaseDbEntity {
  @Column({ length: 255 })
  name: string;

  @OneToMany(() => OrganizationEntity, (o) => o.space)
  organizations?: OrganizationEntity[];

  @OneToMany(() => UserEntity, (u) => u.space)
  users?: UserEntity[];

  @OneToMany(() => PersonEntity, (p) => p.space)
  people?: PersonEntity[];

  @OneToMany(() => PositionEntity, (p) => p.space)
  positions?: PositionEntity[];

  @OneToMany(() => DocumentTypeEntity, (d) => d.space)
  documentsTypes?: DocumentTypeEntity[];

  @OneToMany(() => ApplicationTypeEntity, (a) => a.space)
  applicationsTypes?: ApplicationTypeEntity[];

  @OneToMany(() => DocumentEntity, (d) => d.space)
  documents?: DocumentEntity[];

  @OneToMany(() => ApplicationEntity, (a) => a.space)
  applications?: ApplicationEntity[];

  @OneToMany(() => RouteTemplateEntity, (r) => r.space)
  routes?: RouteTemplateEntity[];

  @OneToMany(() => NqesCertificateEntity, (e) => e.space)
  nqesCertificates?: NqesCertificateEntity[];

  @OneToMany(() => NqesRegisterRequestEntity, (e) => e.space)
  registerNqesCertificatesRequests?: NqesRegisterRequestEntity[];

  @OneToOne(() => IntegrationEntity, (e) => e.space)
  integration?: IntegrationEntity | null;

  @OneToMany(() => Sync1cEventEntity, (e) => e.space)
  sync1cEvents?: Sync1cEventEntity[];

  @OneToMany(() => NqesSignProcessEntity, (e) => e.space)
  nqesSignProcesses?: NqesSignProcessEntity[];

  @OneToMany(() => PoaEntity, (e) => e.space)
  poas?: PoaEntity;

  @OneToMany(() => BillingStatementEntity, (e) => e.space)
  billingStatements?: BillingStatementEntity;

  @OneToMany(() => StatementResponsibleEntity, (e) => e.space)
  statementsResponsible?: StatementResponsibleEntity;

  @OneToMany(() => HiringDocumentsListEntity, (e) => e.space)
  hiringDocuments?: HiringDocumentsListEntity;

  @OneToMany(() => HiringRegulationsListEntity, (e) => e.space)
  hiringRegulations?: StatementResponsibleEntity;
}

import {
  Column,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  RelationId,
} from 'typeorm';

import { FileEntity } from '../../../files/entities/file.entity';
import { BaseDbEntity } from '../../../shared/db/base.entity';
import { ApplicationEntity } from '../../applications/entities/application.entity';
import { MintrudDocumentTypeEntity } from '../../mintrud-documents-types/entities/mintrud-document-type.entity';
import { RouteTemplateEntity } from '../../routes-templates/entities/route-template.entity';
import { SpaceEntity } from '../../spaces/entities/space.entity';
import { TemplateFieldEntity } from '../../template-fields/entities/template-field.entity';

import { ApplicationTypeOrganizationEntity } from './application-type-organization.entity';

export enum ApplicationAttachmentsMode {
  OPTIONAL = 'OPTIONAL',
  REQUIRED = 'REQUIRED',
  UNAVAILABLE = 'UNAVAILABLE',
}

export enum ApplicationTypeCategory {
  /** Ежегодный оплачиваемый отпуск **/
  ANNUAL_PAID_VACATION = 'ANNUAL_PAID_VACATION',

  /** Отпуск без сохранения заработной платы **/
  VACATION_WITHOUT_PAY = 'VACATION_WITHOUT_PAY',

  /** Перенос отпуска **/
  POSTPONEMENT_OF_VACATION = 'POSTPONEMENT_OF_VACATION',

  /** Перевод **/
  TRANSFER = 'TRANSFER',

  /** Увольнение **/
  DISMISSAL = 'DISMISSAL',

  /** Отпуск по беременности **/
  MATERNITY_VACATION = 'MATERNITY_VACATION',

  /** Отпуск по уходу за ребенком **/
  PARENTAL_VACATION = 'PARENTAL_VACATION',

  /** Донорский день **/
  DONOR_DAY = 'DONOR_DAY',

  /** Согласие на работу в выходной день **/
  CONSENT_TO_WORK_ON_DAY_OFF = 'CONSENT_TO_WORK_ON_DAY_OFF',

  /** Ведение трудовой книжки **/
  MAINTAINING_WORK_RECORD = 'MAINTAINING_WORK_RECORD',

  /** Материальная помощь **/
  FINANCIAL_ASSISTANCE = 'FINANCIAL_ASSISTANCE',

  /** Налоговый вычет по налогу на доходы физических лиц на ребенка **/
  PERSONAL_INCOME_TAX_DEDUCTION_FOR_A_CHILD = 'PERSONAL_INCOME_TAX_DEDUCTION_FOR_A_CHILD',

  /** Пользовательская **/
  CUSTOM = 'CUSTOM',
}

@Entity({ name: 'applications_types' })
export class ApplicationTypeEntity extends BaseDbEntity {
  @Column({ type: 'text', nullable: false })
  name: string;

  @Column({ type: 'boolean', nullable: false })
  active: boolean;

  @Column({ name: 'signing_by_employee_ses_enabled', type: 'bool', nullable: false })
  signingByEmployeeSesEnabled: boolean;

  @Column({ name: 'substitutor_creation_hint_enabled', type: 'bool', nullable: false })
  substitutorCreationHintEnabled: boolean;

  @Column({ name: 'allow_retroactively', type: 'bool', nullable: false })
  allowRetroactively: boolean;

  @Column({ name: 'attachments_mode', enum: ApplicationAttachmentsMode, nullable: false })
  attachmentsMode: ApplicationAttachmentsMode;

  @Column({ name: 'attachments_hint', type: 'varchar', length: 4000, nullable: true })
  attachmentsHint: string | null;

  @ManyToOne(() => MintrudDocumentTypeEntity, (t) => t.applicationsTypes)
  @JoinColumn({ name: 'mintrud_document_type_id' })
  mintrudDocumentType?: MintrudDocumentTypeEntity;

  @Column({ name: 'mintrud_document_type_id', type: 'uuid', nullable: false })
  @RelationId((t: ApplicationTypeEntity) => t.mintrudDocumentType)
  mintrudDocumentTypeId: string;

  @Column({ name: 'route_template_id', type: 'uuid', nullable: false })
  @RelationId((at: ApplicationTypeEntity) => at.routeTemplate)
  routeTemplateId: string;

  @ManyToOne(() => RouteTemplateEntity)
  @JoinColumn({
    name: 'route_template_id',
    foreignKeyConstraintName: 'application_type_route_template',
  })
  routeTemplate: RouteTemplateEntity | null;

  @Column({
    enum: ApplicationTypeCategory,
    nullable: false,
    default: ApplicationTypeCategory.CUSTOM,
  })
  category: ApplicationTypeCategory;

  @ManyToOne(() => SpaceEntity, (s) => s.applicationsTypes)
  @JoinColumn({ name: 'space_id' })
  space?: SpaceEntity;

  @Column({ name: 'space_id', type: 'uuid', nullable: true })
  @RelationId((d: ApplicationTypeEntity) => d.space)
  spaceId: string;

  @Column({ name: 'default_template_file_id', type: 'uuid', nullable: true })
  @RelationId((e: ApplicationTypeEntity) => e.defaultTemplateFile)
  defaultTemplateFileId: string | null;

  @OneToOne(() => FileEntity)
  @JoinColumn({
    name: 'default_template_file_id',
    foreignKeyConstraintName: 'application_type_default_template_file',
  })
  defaultTemplateFile?: FileEntity | null;

  @OneToMany(() => ApplicationEntity, (a) => a.applicationType)
  applications?: ApplicationEntity[];

  @OneToMany(() => ApplicationTypeOrganizationEntity, (ato) => ato.applicationType, {
    cascade: true,
  })
  organizationsTemplates?: ApplicationTypeOrganizationEntity[];

  @OneToMany(() => TemplateFieldEntity, (e) => e.applicationType, { cascade: true })
  templateFields?: TemplateFieldEntity[];

  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt: Date | null;
}

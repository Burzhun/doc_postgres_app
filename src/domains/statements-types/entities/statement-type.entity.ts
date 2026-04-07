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
import { MintrudDocumentTypeEntity } from '../../mintrud-documents-types/entities/mintrud-document-type.entity';
import { SpaceEntity } from '../../spaces/entities/space.entity';
import { StatementEntity } from '../../statements/entities/statement.entity';
import { TemplateFieldEntity } from '../../template-fields/entities/template-field.entity';

export enum StatementTypeCategory {
  INCOME_AND_TAXES = 'INCOME_AND_TAXES',
  INCOME_PERIOD = 'INCOME_PERIOD',
  WORKING_EXPERIENCE = 'WORKING_EXPERIENCE',
  STDR = 'STDR',
  INSURANCE_PAYMENTS = 'INSURANCE_PAYMENTS',
  CUSTOM = 'CUSTOM',
}

@Entity({ name: 'statements_types' })
export class StatementTypeEntity extends BaseDbEntity {
  @Column({ type: 'text', nullable: false })
  name: string;

  @Column({ type: 'boolean', nullable: false, default: true })
  active: boolean;

  @Column({ type: 'boolean', nullable: false, default: false })
  system: boolean;

  @ManyToOne(() => SpaceEntity, (s) => s.applicationsTypes)
  @JoinColumn({ name: 'space_id', foreignKeyConstraintName: 'statement_type_space' })
  space?: SpaceEntity;

  @Column({ name: 'space_id', type: 'uuid', nullable: false })
  @RelationId((d: StatementTypeEntity) => d.space)
  spaceId: string;

  @Column({ name: 'request_template_file_id', type: 'uuid', nullable: false })
  @RelationId((e: StatementTypeEntity) => e.requestTemplateFile)
  requestTemplateFileId: string;

  @OneToOne(() => FileEntity)
  @JoinColumn({
    name: 'request_template_file_id',
    foreignKeyConstraintName: 'statement_type_request_template_file',
  })
  requestTemplateFile?: FileEntity;

  @OneToMany(() => TemplateFieldEntity, (e) => e.statementType, { cascade: true })
  templateFields?: TemplateFieldEntity[];

  @Column({
    enum: StatementTypeCategory,
    nullable: false,
    default: StatementTypeCategory.CUSTOM,
  })
  category: StatementTypeCategory;

  @OneToMany(() => StatementEntity, (a) => a.type)
  statements: StatementEntity[];

  @ManyToOne(() => MintrudDocumentTypeEntity, (t) => t.statementTypes)
  @JoinColumn({ name: 'mintrud_document_type_id' })
  mintrudDocumentType?: MintrudDocumentTypeEntity;

  //Дефолтное значение берется из файла defaults/mintrud_types.json, тип "Иные документы"
  @Column({
    name: 'mintrud_document_type_id',
    type: 'uuid',
    nullable: false,
    default: 'a90ac3f3-0fa5-4166-97b7-c18b8a7fe5f5',
  })
  @RelationId((t: StatementTypeEntity) => t.mintrudDocumentType)
  mintrudDocumentTypeId: string;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: string;
}

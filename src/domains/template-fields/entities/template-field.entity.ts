import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  RelationId,
  Unique,
} from 'typeorm';

import { ApplicationTypeEntity } from '../../applications-types/entities/application-type.entity';
import { StatementTypeEntity } from '../../statements-types/entities/statement-type.entity';

export enum TemplateFieldType {
  DATE = 'DATE',
  NUMBER = 'NUMBER',
  TEXT = 'TEXT',
  BOOL = 'BOOL',
  SELECT = 'SELECT',
}

@Entity('template_fields')
@Unique('unique_template_field_type_key', ['applicationTypeId', 'statementTypeId', 'key'])
export class TemplateFieldEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'application_type_id', type: 'uuid', nullable: true })
  @RelationId((e: TemplateFieldEntity) => e.applicationType)
  applicationTypeId?: string;

  @ManyToOne(() => ApplicationTypeEntity, (e) => e.templateFields, {
    nullable: true,
  })
  @JoinColumn({
    name: 'application_type_id',
    foreignKeyConstraintName: 'template_fields_application_type',
  })
  applicationType?: ApplicationTypeEntity;

  @Column({ name: 'statement_type_id', type: 'uuid', nullable: true })
  @RelationId((e: TemplateFieldEntity) => e.applicationType)
  statementTypeId?: string;

  @ManyToOne(() => StatementTypeEntity, (e) => e.templateFields, {})
  @JoinColumn({
    name: 'statement_type_id',
    foreignKeyConstraintName: 'template_fields_statement_type',
  })
  statementType?: StatementTypeEntity;

  @Column({ enum: TemplateFieldType, nullable: false })
  type: TemplateFieldType;

  @Column({ type: 'varchar', length: 255, nullable: false })
  name: string;

  @Column({ type: 'varchar', length: 255, nullable: false })
  key: string;

  @Column({ type: 'bool', nullable: false })
  required: boolean;

  @Column({ type: 'int', nullable: false })
  order: number;

  @Column({ type: 'text', array: true, nullable: false, default: [] })
  options: string[];
}

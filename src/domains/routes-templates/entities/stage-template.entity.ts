import { Column, Entity, JoinColumn, ManyToOne, RelationId } from 'typeorm';

import { BaseDbEntity } from '../../../shared/db/base.entity';

import { RouteTemplateEntity } from './route-template.entity';

export enum StageDeadlineType {
  FIXED_DATE = 'FIXED_DATE',
  WORKING_DAYS = 'WORKING_DAYS',
}

export enum StageCompleteCondition {
  ALL = 'ALL',
  ANY = 'ANY',
}

export enum StageType {
  CREATOR = 'CREATOR',
  SELECTABLE = 'SELECTABLE',
  EMPLOYER = 'EMPLOYER',
  HR = 'HR',
  RESPONSIBLE = 'RESPONSIBLE',
}

export enum StageActionType {
  SIGNING = 'SIGNING',
  APPROVING = 'APPROVING',
  PROCESSING = 'PROCESSING',
  RECEIVING = 'RECEIVING',
  REVIEW = 'REVIEW',
}

export enum StageSigningType {
  ANY = 'ANY',
  SES = 'SES',
  QES = 'QES',
  CLOUD_NQES = 'CLOUD_NQES',
}

@Entity('routes_stages_templates')
export class StageTemplateEntity extends BaseDbEntity {
  @ManyToOne(() => RouteTemplateEntity, (r) => r.stages)
  @JoinColumn({ name: 'route_template_id', foreignKeyConstraintName: 'stage_route_template' })
  route?: RouteTemplateEntity;

  @Column({ name: 'route_template_id', type: 'uuid', nullable: false })
  @RelationId((s: StageTemplateEntity) => s.route)
  routeId: string;

  @Column({ type: 'int', nullable: false })
  order: number;

  @Column({
    name: 'complete_condition',
    type: 'enum',
    enum: StageCompleteCondition,
    nullable: true,
  })
  completeCondition: StageCompleteCondition | null;

  @Column({ type: 'boolean', nullable: false, default: false })
  completed: boolean;

  @Column({ name: 'responsible_enabled', type: 'boolean', nullable: false })
  responsibleEnabled: boolean;

  @Column({ name: 'can_delete_before_stage_completed', type: 'boolean', nullable: false })
  canDeleteBeforeStageCompleted: boolean;

  @Column({ type: 'enum', enum: StageType, nullable: false })
  type: StageType;

  @Column({ name: 'action_type', type: 'enum', enum: StageActionType, nullable: false })
  actionType: StageActionType;

  @Column({ name: 'signing_type', type: 'enum', enum: StageSigningType, nullable: true })
  signingType: StageSigningType | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  placeholder: string | null;

  @Column({ type: 'boolean', nullable: false, default: true })
  required: boolean;

  @Column({ name: 'multiple_signers', type: 'boolean', nullable: false })
  multipleSigners: boolean;

  @Column({ name: 'deadline_type', type: 'enum', enum: StageDeadlineType, nullable: true })
  deadlineType: StageDeadlineType | null;

  @Column({ name: 'deadline_date', type: 'date', nullable: true })
  deadlineDate: Date | null;

  @Column({ name: 'deadline_days', type: 'int', nullable: true })
  deadlineDays: number | null;
}

import { Column, Entity, JoinColumn, ManyToOne, OneToMany, RelationId } from 'typeorm';

import { BaseDbEntity } from '../../../shared/db/base.entity';
import {
  StageActionType,
  StageCompleteCondition,
  StageDeadlineType,
  StageSigningType,
  StageType,
} from '../../routes-templates/entities/stage-template.entity';

import { ParticipantEntity } from './participant.entity';
import { RouteEntity } from './route.entity';

@Entity('routes_stages')
export class StageEntity extends BaseDbEntity {
  @ManyToOne(() => RouteEntity, (r) => r.stages)
  @JoinColumn({ name: 'route_id', foreignKeyConstraintName: 'stage_route' })
  route?: RouteEntity;

  @Column({ name: 'route_id', type: 'uuid', nullable: false })
  @RelationId((s: StageEntity) => s.route)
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

  @Column({ name: 'multiple_signers', type: 'boolean', nullable: false })
  multipleSigners: boolean;

  @Column({ name: 'started_at', type: 'timestamp', nullable: true })
  startedAt: Date | null;

  @Column({ name: 'completed_at', type: 'timestamp', nullable: true })
  completedAt: Date | null;

  @Column({ name: 'rejected_at', type: 'timestamp', nullable: true })
  rejectedAt: Date | null;

  @Column({ name: 'deadline_type', type: 'enum', enum: StageDeadlineType, nullable: true })
  deadlineType: StageDeadlineType | null;

  @Column({ name: 'deadline_date', type: 'date', nullable: true })
  deadlineDate: Date | null;

  @Column({ name: 'deadline_days', type: 'int', nullable: true })
  deadlineDays: number | null;

  @Column({ name: 'deadline_at', type: 'timestamp', nullable: true })
  deadlineAt: Date | null;

  @Column({ name: 'deadline_notified_at', type: 'timestamp', nullable: true })
  deadlineNotifiedAt: Date | null;

  @Column({ name: 'overdue_notified_at', type: 'timestamp', nullable: true })
  overdueNotifiedAt: Date | null;

  @OneToMany(() => ParticipantEntity, (p) => p.stage, { cascade: true })
  participants: ParticipantEntity[];
}

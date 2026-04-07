import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, RelationId } from 'typeorm';

import { UserEntity } from '../../users/entities/user.entity';

import { StageEntity } from './stage.entity';

export enum ParticipantStageSigningType {
  SES = 'SES',
  QES = 'QES',
  CLOUD_NQES = 'CLOUD_NQES',
}

@Entity('stages_participants')
export class ParticipantEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid', nullable: false })
  userId: string;

  @ManyToOne(() => UserEntity, (u) => u.stagesParticipant)
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'stages_participant_user' })
  user?: UserEntity;

  @Column({ name: 'seen_at', type: 'timestamp', nullable: true })
  seenAt: Date | null;

  @Column({ name: 'signed_at', type: 'timestamp', nullable: true })
  signedAt: Date | null;

  @Column({ name: 'approved_at', type: 'timestamp', nullable: true })
  approvedAt: Date | null;

  @Column({ name: 'reviewed_at', type: 'timestamp', nullable: true })
  reviewedAt: Date | null;

  @Column({ name: 'processed_at', type: 'timestamp', nullable: true })
  processedAt: Date | null;

  @Column({ name: 'rejected_at', type: 'timestamp', nullable: true })
  rejectedAt: Date | null;

  @ManyToOne(() => StageEntity, (s) => s.participants)
  @JoinColumn({ name: 'stage_id', foreignKeyConstraintName: 'participant_stage' })
  stage?: StageEntity;

  @Column({ name: 'stage_id', type: 'uuid', nullable: false })
  @RelationId((p: ParticipantEntity) => p.stage)
  stageId: string;

  @Column({ name: 'signing_type', type: 'enum', enum: ParticipantStageSigningType, nullable: true })
  signingType: ParticipantStageSigningType | null;
}

import { ApiProperty } from '@nestjs/swagger';
import { Expose, Transform, Type } from 'class-transformer';

import { CandidateResponse } from '../../hiring/process/responses/candidate.response';
import { PersonResponse } from '../../people/responses/person.response';
import {
  StageActionType,
  StageCompleteCondition,
  StageDeadlineType,
  StageSigningType,
  StageType,
} from '../../routes-templates/entities/stage-template.entity';
import { UserRole } from '../../users/users.constants';
import { ParticipantStageSigningType } from '../entities/participant.entity';

export class RouteParticipantUserResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({ type: () => PersonResponse, nullable: true })
  @Type(() => PersonResponse)
  person: PersonResponse | null;

  @Expose()
  @ApiProperty({ enum: UserRole, enumName: 'EUserRole' })
  role: UserRole;

  @Expose()
  @ApiProperty({ type: () => CandidateResponse, nullable: true })
  @Type(() => CandidateResponse)
  hiringCandidate: CandidateResponse | null;
}

export class RouteParticipantResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  userId: string;

  @Expose()
  @ApiProperty({ type: () => RouteParticipantUserResponse })
  @Type(() => RouteParticipantUserResponse)
  user: RouteParticipantUserResponse;

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  seenAt: Date | null;

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  signedAt: Date | null;

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  approvedAt: Date | null;

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  reviewedAt: Date | null;

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  processedAt: Date | null;

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  rejectedAt: Date | null;

  @Expose()
  @ApiProperty({
    enum: ParticipantStageSigningType,
    enumName: 'EParticipantStageSigningType',
    nullable: true,
  })
  signingType: ParticipantStageSigningType | null;
}

export class RouteStageResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  order: number;

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  startedAt: Date | null;

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  completedAt: Date | null;

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  rejectedAt: Date | null;

  @Expose()
  @ApiProperty({
    enum: StageCompleteCondition,
    enumName: 'EStageCompleteCondition',
    nullable: true,
  })
  completeCondition: StageCompleteCondition | null;

  @Expose()
  @ApiProperty()
  responsibleEnabled: boolean;

  @Expose()
  @ApiProperty()
  canDeleteBeforeStageCompleted: boolean;

  @Expose()
  @ApiProperty({
    enum: StageType,
    enumName: 'EStageType',
  })
  type: StageType;

  @Expose()
  @ApiProperty({
    enum: StageActionType,
    enumName: 'EStageActionType',
  })
  actionType: StageActionType;

  @Expose()
  @ApiProperty({
    enum: StageSigningType,
    enumName: 'EStageSigningType',
    nullable: true,
  })
  signingType: StageSigningType | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  placeholder: string | null;

  @Expose()
  @ApiProperty()
  multipleSigners: boolean;

  @Expose()
  @ApiProperty({ enum: StageDeadlineType, enumName: 'EStageDeadlineType', nullable: true })
  deadlineType: StageDeadlineType | null;

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  deadlineDate: Date | null;

  @Expose()
  @ApiProperty({ type: Number, nullable: true })
  deadlineDays: number | null;

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  deadlineAt: Date | null;

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  deadlineNotifiedAt: Date | null;

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  overdueNotifiedAt: Date | null;

  @Expose()
  @ApiProperty({ type: Boolean })
  @Transform(({ obj }) => {
    const deadlineAt = obj.deadlineAt;
    return (
      deadlineAt != null &&
      new Date(deadlineAt) < new Date() &&
      obj.completedAt == null &&
      obj.rejectedAt == null
    );
  })
  isOverdue: boolean;

  @Expose()
  @ApiProperty({ type: () => RouteParticipantResponse, isArray: true })
  @Type(() => RouteParticipantResponse)
  participants: RouteParticipantResponse[];
}

export class RouteResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  templateId: string;

  @Expose()
  @ApiProperty({ type: () => RouteStageResponse, isArray: true })
  @Type(() => RouteStageResponse)
  stages: RouteStageResponse[];
}

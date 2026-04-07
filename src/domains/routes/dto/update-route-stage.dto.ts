import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';

import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';
import {
  ARRAY_VALIDATION_MESSAGE,
  UUID_VALIDATION_MESSAGE,
} from '../../../shared/lib/validation-messages';
import {
  StageActionType,
  StageCompleteCondition,
  StageDeadlineType,
  StageSigningType,
  StageType,
} from '../../routes-templates/entities/stage-template.entity';

export class UpdateRouteStageDto {
  @ApiProperty({ enum: StageType, enumName: 'EStageType' })
  @IsEnum(StageType)
  @IsOptional()
  type?: StageType;

  @ApiProperty()
  @IsInt()
  @IsOptional()
  @Min(1)
  order?: number;

  @ApiProperty({
    enum: StageCompleteCondition,
    enumName: 'EStageCompleteCondition',
    nullable: true,
  })
  @IsEnum(StageCompleteCondition)
  @IsNullable()
  @IsOptional()
  completeCondition?: StageCompleteCondition | null;

  @ApiProperty()
  @IsBoolean()
  @IsOptional()
  responsibleEnabled?: boolean;

  @ApiProperty()
  @IsBoolean()
  @IsOptional()
  canDeleteBeforeStageCompleted?: boolean;

  @ApiProperty({ enum: StageActionType, enumName: 'EStageActionType' })
  @IsEnum(StageActionType)
  @IsOptional()
  actionType?: StageActionType;

  @ApiProperty({
    enum: StageSigningType,
    enumName: 'EStageSigningType',
    nullable: true,
  })
  @IsEnum(StageSigningType)
  @IsOptional()
  @IsNullable()
  signingType?: StageSigningType | null;

  @ApiProperty()
  @IsString()
  @IsOptional()
  @IsNullable()
  placeholder?: string;

  @ApiProperty()
  @IsBoolean()
  @IsOptional()
  multipleSigners?: boolean;

  @ApiPropertyOptional({
    description: 'Список ID физ. лиц участников этапа',
    isArray: true,
    type: 'string',
    format: 'uuid',
  })
  @IsUUID('all', { each: true, message: UUID_VALIDATION_MESSAGE })
  @IsArray({ message: ARRAY_VALIDATION_MESSAGE })
  @IsOptional()
  participantsIds?: string[];

  @ApiProperty({ enum: StageDeadlineType, enumName: 'EStageDeadlineType', nullable: true })
  @IsEnum(StageDeadlineType)
  @IsNullable()
  @IsOptional()
  deadlineType?: StageDeadlineType | null;

  @ApiProperty({ type: String, nullable: true, description: 'ISO 8601 date string (FIXED_DATE)' })
  @IsDateString()
  @IsNullable()
  @IsOptional()
  deadlineDate?: string | null;

  @ApiProperty({ nullable: true, description: 'Рабочие дни с начала этапа (WORKING_DAYS)' })
  @IsInt()
  @Min(1)
  @Max(365)
  @IsNullable()
  @IsOptional()
  deadlineDays?: number | null;
}

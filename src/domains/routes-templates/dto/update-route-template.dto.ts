import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';
import { UUID_VALIDATION_MESSAGE } from '../../../shared/lib/validation-messages';
import { RouteType } from '../entities/route-template.entity';
import {
  StageActionType,
  StageCompleteCondition,
  StageDeadlineType,
  StageSigningType,
  StageType,
} from '../entities/stage-template.entity';

export class UpdateRouteTemplateStageDto {
  @ApiProperty({ type: String, nullable: true })
  @IsUUID()
  @IsNullable()
  id: string | null;

  @ApiProperty({ enum: StageType, enumName: 'EStageType' })
  @IsEnum(StageType)
  type: StageType;

  @ApiProperty()
  @IsInt()
  order: number;

  @ApiProperty({
    enum: StageCompleteCondition,
    enumName: 'EStageCompleteCondition',
    nullable: true,
  })
  @IsEnum(StageCompleteCondition)
  @IsNullable()
  completeCondition: StageCompleteCondition | null;

  @ApiProperty()
  @IsBoolean()
  responsibleEnabled: boolean;

  @ApiProperty()
  @IsBoolean()
  canDeleteBeforeStageCompleted: boolean;

  @ApiProperty({ enum: StageActionType, enumName: 'EStageActionType' })
  @IsEnum(StageActionType)
  actionType: StageActionType;

  @ApiProperty({
    enum: StageSigningType,
    enumName: 'EStageSigningType',
    nullable: true,
  })
  @IsEnum(StageSigningType)
  @IsNullable()
  signingType: StageSigningType | null;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @IsNullable()
  placeholder: string;

  @ApiProperty()
  @IsBoolean()
  multipleSigners: boolean;

  @ApiPropertyOptional({ enum: StageDeadlineType, enumName: 'EStageDeadlineType', nullable: true })
  @IsEnum(StageDeadlineType)
  @IsNullable()
  @IsOptional()
  deadlineType?: StageDeadlineType | null;

  @ApiProperty({ type: String, format: 'date' })
  @IsDateString()
  @IsNullable()
  @IsOptional()
  deadlineDate?: string | null;

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    description: 'Рабочие дни с начала этапа (WORKING_DAYS)',
  })
  @IsInt()
  @Min(1)
  @Max(365)
  @IsNullable()
  @IsOptional()
  deadlineDays?: number | null;
}

export class UpdateRouteTemplateDto {
  @ApiProperty()
  @MaxLength(255)
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty()
  @IsBoolean()
  active: boolean;

  @ApiProperty({ enum: RouteType, enumName: 'ERouteType' })
  @IsEnum(RouteType)
  signingObjectType: RouteType;

  @ApiProperty({ type: 'string', format: 'uuid', nullable: true })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE })
  @IsNullable()
  organizationId: string | null;

  @ApiProperty({ type: UpdateRouteTemplateStageDto, isArray: true })
  @ValidateNested({ each: true })
  @ArrayMinSize(1)
  @IsArray()
  @Type(() => UpdateRouteTemplateStageDto)
  stages: UpdateRouteTemplateStageDto[];
}

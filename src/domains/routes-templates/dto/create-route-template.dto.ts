import { ApiProperty } from '@nestjs/swagger';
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
import {
  ARRAY_MIN_SIZE_VALIDATION_MESSAGE,
  ARRAY_VALIDATION_MESSAGE,
  BOOL_VALIDATION_MESSAGE,
  EMPTY_VALIDATION_MESSAGE,
  ENUM_VALIDATION_MESSAGE,
  INT_VALIDATION_MESSAGE,
  MAX_LENGTH_VALIDATION_MESSAGE,
  NESTED_VALIDATION_MESSAGE,
  STRING_VALIDATION_MESSAGE,
  UUID_VALIDATION_MESSAGE,
} from '../../../shared/lib/validation-messages';
import { RouteType } from '../entities/route-template.entity';
import {
  StageActionType,
  StageCompleteCondition,
  StageDeadlineType,
  StageSigningType,
  StageType,
} from '../entities/stage-template.entity';

export class CreateRouteTemplateStageDto {
  @ApiProperty({ description: 'Порядковый номер этапа' })
  @IsInt({ message: INT_VALIDATION_MESSAGE })
  order: number;

  @ApiProperty({ enum: StageType, enumName: 'EStageType', description: 'Тип этапа' })
  @IsEnum(StageType, { message: ENUM_VALIDATION_MESSAGE })
  type: StageType;

  @ApiProperty({ enum: StageActionType, enumName: 'EStageActionType', description: 'Тип действия' })
  @IsEnum(StageActionType, { message: ENUM_VALIDATION_MESSAGE })
  actionType: StageActionType;

  @ApiProperty({
    enum: StageSigningType,
    enumName: 'EStageSigningType',
    nullable: true,
    description: 'Тип подписи, если выбран тип действия SIGNING',
  })
  @IsEnum(StageSigningType, { message: ENUM_VALIDATION_MESSAGE })
  @IsNullable()
  signingType: StageSigningType | null;

  @ApiProperty({
    enum: StageCompleteCondition,
    enumName: 'EStageCompleteCondition',
    nullable: true,
    description: 'Условие завершение этапа, если разрешен множественный выбор участников',
  })
  @IsEnum(StageCompleteCondition, { message: ENUM_VALIDATION_MESSAGE })
  @IsNullable()
  completeCondition: StageCompleteCondition | null;

  @ApiProperty({ description: 'Включен ли выбор ответственного на этом этапе' })
  @IsBoolean({ message: BOOL_VALIDATION_MESSAGE })
  responsibleEnabled: boolean;

  @ApiProperty({ description: 'Разрешено ли удаление документа на этом этапе' })
  @IsBoolean({ message: BOOL_VALIDATION_MESSAGE })
  canDeleteBeforeStageCompleted: boolean;

  @ApiProperty({ description: 'Наименование этапа', type: 'string' })
  @IsNotEmpty({ message: EMPTY_VALIDATION_MESSAGE })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  @IsNullable()
  placeholder: string | null;

  @ApiProperty({ description: 'Разрешено ли множество участников в этапе' })
  @IsBoolean({ message: BOOL_VALIDATION_MESSAGE })
  multipleSigners: boolean;

  @ApiProperty({ enum: StageDeadlineType, enumName: 'EStageDeadlineType', nullable: true })
  @IsEnum(StageDeadlineType, { message: ENUM_VALIDATION_MESSAGE })
  @IsNullable()
  @IsOptional()
  deadlineType: StageDeadlineType | null;

  @ApiProperty({ type: String, format: 'date' })
  @IsDateString()
  @IsNullable()
  deadlineDate: string | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Рабочие дни с начала этапа (WORKING_DAYS)',
  })
  @IsInt({ message: INT_VALIDATION_MESSAGE })
  @Min(1)
  @Max(365)
  @IsNullable()
  @IsOptional()
  deadlineDays: number | null;
}

export class CreateRouteTemplateDto {
  @ApiProperty()
  @MaxLength(255, { message: MAX_LENGTH_VALIDATION_MESSAGE })
  @IsNotEmpty({ message: EMPTY_VALIDATION_MESSAGE })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  name: string;

  @ApiProperty()
  @IsBoolean({ message: BOOL_VALIDATION_MESSAGE })
  active: boolean;

  @ApiProperty({ enum: RouteType, enumName: 'ERouteType' })
  @IsEnum(RouteType, { message: ENUM_VALIDATION_MESSAGE })
  signingObjectType: RouteType;

  @ApiProperty({ type: 'string', format: 'uuid', nullable: true })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE })
  @IsNullable()
  organizationId: string | null;

  @ApiProperty({ type: CreateRouteTemplateStageDto, isArray: true })
  @ValidateNested({ each: true, message: NESTED_VALIDATION_MESSAGE })
  @ArrayMinSize(1, { message: ARRAY_MIN_SIZE_VALIDATION_MESSAGE })
  @IsArray({ message: ARRAY_VALIDATION_MESSAGE })
  @Type(() => CreateRouteTemplateStageDto)
  stages: CreateRouteTemplateStageDto[];
}

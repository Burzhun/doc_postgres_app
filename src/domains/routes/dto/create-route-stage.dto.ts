import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';
import {
  ARRAY_VALIDATION_MESSAGE,
  BOOL_VALIDATION_MESSAGE,
  EMPTY_VALIDATION_MESSAGE,
  ENUM_VALIDATION_MESSAGE,
  INT_VALIDATION_MESSAGE,
  STRING_VALIDATION_MESSAGE,
  UUID_VALIDATION_MESSAGE,
} from '../../../shared/lib/validation-messages';
import {
  StageActionType,
  StageCompleteCondition,
  StageSigningType,
  StageType,
} from '../../routes-templates/entities/stage-template.entity';

export class CreateRouteStageDto {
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
}

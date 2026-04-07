import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsNotEmpty,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';

import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';
import {
  ARRAY_MIN_SIZE_VALIDATION_MESSAGE,
  ARRAY_VALIDATION_MESSAGE,
  DATE_VALIDATION_MESSAGE,
  EMPTY_VALIDATION_MESSAGE,
  MAX_LENGTH_VALIDATION_MESSAGE,
  NESTED_VALIDATION_MESSAGE,
  STRING_VALIDATION_MESSAGE,
  UUID_VALIDATION_MESSAGE,
} from '../../../shared/lib/validation-messages';
import { CreateRouteTemplateStageDto } from '../../routes-templates/dto/create-route-template.dto';

export class CreateDocumentStageFrom1cDto extends CreateRouteTemplateStageDto {
  @ApiProperty({
    description: 'Список ID физ. лиц участников этапа из 1С',
    isArray: true,
    type: 'string',
    format: 'uuid',
  })
  @IsUUID('all', { each: true, message: UUID_VALIDATION_MESSAGE })
  @IsArray({ message: ARRAY_VALIDATION_MESSAGE })
  participantsIds: string[];
}

export class CreateDocumentFrom1cDto {
  @ApiProperty({ description: 'ID документа в 1С', type: 'string', format: 'uuid' })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE })
  id: string;

  @ApiProperty({ type: 'string', nullable: true })
  @IsNotEmpty({ message: EMPTY_VALIDATION_MESSAGE })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  @IsNullable()
  number: string | null;

  @ApiProperty({ type: 'string', nullable: true, maxLength: 4000 })
  @IsNotEmpty({ message: EMPTY_VALIDATION_MESSAGE })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  @MaxLength(4000, { message: MAX_LENGTH_VALIDATION_MESSAGE })
  @IsNullable()
  notice: string | null;

  @ApiProperty({ type: Date })
  @IsDateString({ strict: true }, { message: DATE_VALIDATION_MESSAGE })
  date: string;

  @ApiProperty({ type: 'string', format: 'uuid', description: 'ID вида документа в 1С' })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE })
  documentTypeId: string;

  @ApiProperty({ type: 'string', format: 'uuid', description: 'ID организации в 1С' })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE })
  organizationId: string;

  @ApiProperty({ type: 'string', format: 'uuid', description: 'ID файла документа' })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE })
  fileId: string;

  @ApiProperty({
    type: 'string',
    format: 'uuid',
    description: 'ID физ. лица из 1С, создающего документ в КЭДО',
  })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE })
  creatorId: string;

  @ApiProperty({
    type: CreateDocumentStageFrom1cDto,
    isArray: true,
    description: 'Список этапов маршрута',
  })
  @ValidateNested({ each: true, message: NESTED_VALIDATION_MESSAGE })
  @ArrayMinSize(1, { message: ARRAY_MIN_SIZE_VALIDATION_MESSAGE })
  @IsArray({ message: ARRAY_VALIDATION_MESSAGE })
  @Type(() => CreateDocumentStageFrom1cDto)
  stages: CreateDocumentStageFrom1cDto[];
}

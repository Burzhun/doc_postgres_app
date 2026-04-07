import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';

import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';

export enum DocumentStageType {
  PERSON = 'PERSON',
  ORGANIZATION = 'ORGANIZATION',
  DEPARTMENTS = 'DEPARTMENTS',
}

export class CreateRouteStageFromTemplateDto {
  @ApiProperty({ type: 'string', nullable: true })
  @IsUUID()
  @IsNullable()
  templateId: string | null;

  @ApiPropertyOptional({ enum: DocumentStageType, enumName: 'DocumentStageType' })
  @IsEnum(DocumentStageType)
  @IsOptional()
  participantSelect?: DocumentStageType;

  @ApiProperty({ type: String, isArray: true })
  @IsUUID('all', { each: true })
  @IsArray()
  participants: string[];
}

export class CreateDocumentsGroupFilesDto {
  @ApiProperty({ type: 'string', format: 'uuid' })
  @IsUUID()
  fileId: string;

  @ApiProperty({ type: String, nullable: true })
  @IsString()
  @IsNullable()
  number: string | null;

  @ApiProperty({ type: 'string', format: 'uuid' })
  @IsUUID()
  documentTypeId: string;
}

export class CreateDocumentsGroupDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty({ type: Date })
  @IsDateString({ strict: true })
  date: string;

  @ApiProperty({ type: 'string', format: 'uuid' })
  @IsUUID()
  organizationId: string;

  @ApiPropertyOptional({ type: 'string', format: 'uuid' })
  @IsUUID()
  @IsOptional()
  hiringProcessId?: string;

  @ApiProperty({ type: CreateDocumentsGroupFilesDto, isArray: true })
  @ValidateNested({ each: true })
  @ArrayMinSize(1)
  @IsArray()
  @Type(() => CreateDocumentsGroupFilesDto)
  documents: CreateDocumentsGroupFilesDto[];

  @ApiProperty({ type: 'string', format: 'uuid' })
  @IsUUID()
  routeTemplateId: string;

  @ApiProperty({ type: CreateRouteStageFromTemplateDto, isArray: true })
  @ValidateNested({ each: true })
  @ArrayMinSize(1)
  @IsArray()
  @Type(() => CreateRouteStageFromTemplateDto)
  stages: CreateRouteStageFromTemplateDto[];
}

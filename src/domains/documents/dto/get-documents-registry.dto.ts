import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

import {
  swaggerDateStringExample,
  swaggerUUIDExample,
} from '../../../shared/constants/swagger-examples.constants';

//   DRAFT = 'draft',
//   IN_PROCESS = 'in_process',
//   COMPLETED = 'completed',
//   REJECTED = 'rejected',
//   DELETED = 'deleted',
//   ANNULLED = 'annulled',

export enum GetDocumentRegistryStatus {
  DRAFT = 'draft',
  IN_PROCESS = 'in_process',
  COMPLETED = 'completed',
  REJECTED = 'rejected',
  DELETED = 'deleted',
  ANNULLED = 'annulled',
  AWAITING_MY_SIGNING = 'AWAITING_MY_SIGNING',
}

export class GetDocumentsRegistryDto {
  @ApiPropertyOptional({ enum: GetDocumentRegistryStatus, enumName: 'EGetDocumentRegistryStatus' })
  @IsEnum(GetDocumentRegistryStatus)
  @IsOptional()
  status?: GetDocumentRegistryStatus;

  @ApiPropertyOptional()
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  number?: string;

  @ApiPropertyOptional({ example: swaggerUUIDExample })
  @IsUUID()
  @IsOptional()
  documentTypeId?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ example: swaggerDateStringExample })
  @IsDateString()
  @IsOptional()
  dateFrom?: string;

  @ApiPropertyOptional({ example: swaggerDateStringExample })
  @IsDateString()
  @IsOptional()
  dateTo?: string;

  @ApiPropertyOptional({ example: swaggerUUIDExample })
  @IsUUID()
  @IsOptional()
  organizationId?: string;

  @ApiPropertyOptional({ example: swaggerUUIDExample })
  @IsUUID()
  @IsOptional()
  participantUserId?: string;

  @ApiPropertyOptional({ example: swaggerUUIDExample })
  @IsUUID()
  @IsOptional()
  hrUserId?: string;

  @ApiPropertyOptional({ example: swaggerUUIDExample })
  @IsUUID()
  @IsOptional()
  managerUserId?: string;

  @ApiPropertyOptional({ example: swaggerUUIDExample })
  @IsUUID()
  @IsOptional()
  responsibleUserId?: string;

  @ApiPropertyOptional({ example: swaggerUUIDExample })
  @IsUUID()
  @IsOptional()
  departmentId?: string;

  @ApiPropertyOptional({ example: swaggerUUIDExample })
  @IsUUID()
  @IsOptional()
  employeePositionId?: string;

  @ApiPropertyOptional({ example: swaggerUUIDExample })
  @IsUUID()
  @IsOptional()
  managerId?: string;

  @ApiPropertyOptional({ example: swaggerUUIDExample })
  @IsUUID()
  @IsOptional()
  creatorId?: string;

  @ApiPropertyOptional({ example: swaggerDateStringExample })
  @IsDateString()
  @IsOptional()
  createdAtFrom?: string;

  @ApiPropertyOptional({ example: swaggerDateStringExample })
  @IsDateString()
  @IsOptional()
  createdAtTo?: string;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  limit?: number;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  offset?: number;
}

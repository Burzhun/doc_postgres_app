import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsNumber, IsOptional, IsUUID } from 'class-validator';

import { swaggerUUIDExample } from '../../../shared/constants/swagger-examples.constants';

export enum GetApplicationsRegistryStatus {
  AWAITING_OTHERS_SIGNING = 'AWAITING_OTHERS_SIGNING',
  AWAITING_MY_SIGNING = 'AWAITING_MY_SIGNING',
  REJECTED = 'REJECTED',
  SIGNED = 'SIGNED',
  DELETED = 'DELETED',
}

export class GetApplicationsRegistryDto {
  @ApiPropertyOptional({
    enum: GetApplicationsRegistryStatus,
    enumName: 'EGetApplicationsRegistryStatus',
  })
  @IsEnum(GetApplicationsRegistryStatus)
  @IsOptional()
  status?: GetApplicationsRegistryStatus;

  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  applicationTypeId?: string;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  dateFrom?: string;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  dateTo?: string;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  createdAtFrom?: string;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  createdAtTo?: string;

  @ApiPropertyOptional({ example: swaggerUUIDExample })
  @IsUUID()
  @IsOptional()
  organizationId?: string;

  @ApiPropertyOptional({ example: swaggerUUIDExample })
  @IsUUID()
  @IsOptional()
  departmentId?: string;

  @ApiPropertyOptional({ example: swaggerUUIDExample })
  @IsUUID()
  @IsOptional()
  managerUserId?: string;

  @ApiPropertyOptional({ example: swaggerUUIDExample })
  @IsUUID()
  @IsOptional()
  hrUserId?: string;

  @ApiPropertyOptional({ example: swaggerUUIDExample })
  @IsUUID()
  @IsOptional()
  responsibleUserId?: string;

  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  employeePersonId?: string;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  limit?: number;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  offset?: number;
}

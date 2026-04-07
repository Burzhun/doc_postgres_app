import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';

import { UserRole } from '../../users/users.constants';

export enum EmployeeStatus {
  DISMISSED = 'DISMISSED',
  ACTIVE = 'ACTIVE',
}

export class GetEmployeesListParamsDto {
  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  personId?: string;

  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  departmentId?: string;

  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  organizationId?: string;

  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  positionId?: string;

  @ApiPropertyOptional({ enum: EmployeeStatus, enumName: 'EEmployeeStatus' })
  @IsEnum(EmployeeStatus)
  @IsOptional()
  status?: EmployeeStatus;

  @ApiPropertyOptional()
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  documentNumber?: string;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  userExists?: boolean;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  hasCertificates?: boolean;

  @ApiPropertyOptional()
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional()
  @Min(0)
  @IsNumber()
  @IsOptional()
  limit?: number;

  @ApiPropertyOptional()
  @Min(0)
  @IsNumber()
  @IsOptional()
  offset?: number;

  @ApiPropertyOptional()
  @IsEnum(UserRole)
  @IsNotEmpty()
  @IsOptional()
  userRole?: string;
}

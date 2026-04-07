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
} from '../../../../shared/constants/swagger-examples.constants';
import { HiringProcessStatus } from '../entities/hiring-process.entity';

export class GetHiringProcessesListDto {
  @ApiPropertyOptional({ enum: HiringProcessStatus, enumName: 'EHiringProcessStatus' })
  @IsEnum(HiringProcessStatus)
  @IsOptional()
  status?: HiringProcessStatus;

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
  positionId?: string;

  @ApiPropertyOptional({ example: swaggerDateStringExample })
  @IsDateString({ strict: true })
  @IsOptional()
  startDateFrom?: string;

  @ApiPropertyOptional({ example: swaggerDateStringExample })
  @IsDateString({ strict: true })
  @IsOptional()
  startDateTo?: string;

  @ApiPropertyOptional({ example: 'Иванов Иван' })
  @IsNotEmpty()
  @IsString()
  @IsOptional()
  candidateName?: string;

  @ApiPropertyOptional({ example: 'Иванов Иван' })
  @IsNotEmpty()
  @IsString()
  @IsOptional()
  responsiblePersonName?: string;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  offset?: number;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  limit?: number;
}

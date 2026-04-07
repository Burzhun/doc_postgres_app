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
} from 'src/shared/constants/swagger-examples.constants';

import { EStatementStatus } from '../entities/statement.entity';

export class GetPersonStatementsDto {
  @ApiPropertyOptional({ example: swaggerUUIDExample })
  @IsUUID()
  @IsOptional()
  statementTypeId?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  number?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ example: swaggerUUIDExample })
  @IsUUID()
  @IsOptional()
  organizationId?: string;

  @ApiPropertyOptional({ enum: EStatementStatus, enumName: 'EStatementStatus' })
  @IsEnum(EStatementStatus)
  @IsOptional()
  status?: EStatementStatus;

  @ApiPropertyOptional({ example: swaggerDateStringExample })
  @IsDateString()
  @IsOptional()
  dateFrom?: string;

  @ApiPropertyOptional({ example: swaggerDateStringExample })
  @IsDateString()
  @IsOptional()
  dateTo?: string;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  limit?: number;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  offset?: number;
}

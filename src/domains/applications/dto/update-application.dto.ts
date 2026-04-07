import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsUUID } from 'class-validator';

import {
  swaggerDateStringExample,
  swaggerUUIDExample,
} from '../../../shared/constants/swagger-examples.constants';

export class UpdateApplicationDto {
  @ApiPropertyOptional({ example: swaggerDateStringExample })
  @IsDateString()
  @IsOptional()
  date?: string;

  @ApiPropertyOptional({ example: swaggerUUIDExample })
  @IsUUID()
  @IsOptional()
  applicationTypeId?: string;

  @ApiPropertyOptional({ example: swaggerUUIDExample })
  @IsUUID()
  @IsOptional()
  fileId?: string;

  @ApiPropertyOptional({ type: String, isArray: true })
  @IsUUID('all', { each: true })
  @IsOptional()
  attachmentsIds?: string[];
}

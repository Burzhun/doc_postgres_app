import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

import { swaggerUUIDExample } from '../../../shared/constants/swagger-examples.constants';
import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';

export class UpdateDocumentTypeDto {
  @ApiPropertyOptional()
  @IsNotEmpty()
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  signingByEmployeeSesEnabled?: boolean;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  substitutorCreationHintEnabled?: boolean;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  visible?: boolean;

  @ApiPropertyOptional({ example: swaggerUUIDExample })
  @IsUUID()
  @IsOptional()
  mintrudDocumentTypeId?: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsUUID()
  @IsNullable()
  @IsOptional()
  defaultRouteTemplateId?: string | null;
}

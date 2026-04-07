import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsUUID } from 'class-validator';

import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';

export class UpdateDocumentDto {
  @ApiPropertyOptional()
  @IsOptional()
  number?: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsNullable()
  @IsOptional()
  notice?: string | null;

  @ApiPropertyOptional({ type: Date, nullable: false })
  @IsDateString()
  @IsOptional()
  date?: string;

  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  documentTypeId?: string;

  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  organizationId?: string;
}

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsNotEmpty, IsOptional, IsString } from 'class-validator';

import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';

export class UpdateAbsenceDto {
  @ApiPropertyOptional()
  @IsDateString({ strict: true })
  @IsOptional()
  dateFrom?: string;

  @ApiPropertyOptional()
  @IsDateString({ strict: true })
  @IsOptional()
  dateTo?: string;

  @ApiPropertyOptional({ nullable: true, type: String })
  @IsString()
  @IsOptional()
  @IsNullable()
  @IsNotEmpty()
  comment?: string | null;
}

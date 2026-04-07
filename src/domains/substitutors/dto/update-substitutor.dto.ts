import { ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray, IsDateString, IsEnum, IsOptional, IsUUID } from 'class-validator';

import { SubstitutorType } from '../entities/substitutor.entity';

export class UpdateSubstitutorDto {
  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  substitutorUserId?: string;

  @ApiPropertyOptional({ type: Date })
  @IsDateString()
  @IsOptional()
  dateFrom?: string;

  @ApiPropertyOptional({ type: Date })
  @IsDateString()
  @IsOptional()
  dateTo?: string;

  @ApiPropertyOptional({ enum: SubstitutorType, enumName: 'ESubstitutorType', isArray: true })
  @IsEnum(SubstitutorType, { each: true })
  @ArrayNotEmpty()
  @IsArray()
  @IsOptional()
  types?: SubstitutorType[];
}

import { ApiProperty } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray, IsDateString, IsEnum, IsUUID } from 'class-validator';

import { SubstitutorType } from '../entities/substitutor.entity';

export class CreateSubstitutorDto {
  @ApiProperty()
  @IsUUID()
  userId: string;

  @ApiProperty()
  @IsUUID()
  substitutorUserId: string;

  @ApiProperty({ type: Date })
  @IsDateString()
  dateFrom: string;

  @ApiProperty({ type: Date })
  @IsDateString()
  dateTo: string;

  @ApiProperty({ enum: SubstitutorType, enumName: 'ESubstitutorType', isArray: true })
  @IsEnum(SubstitutorType, { each: true })
  @ArrayNotEmpty()
  @IsArray()
  types: SubstitutorType[];
}

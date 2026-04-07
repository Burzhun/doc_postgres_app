import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsNotEmpty, IsString, IsUUID } from 'class-validator';

import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';
import { AbsenceType } from '../absences.constants';

export class CreateAbsenceDto {
  @ApiProperty()
  @IsUUID()
  @IsNotEmpty()
  employeeId: string;

  @ApiProperty({ enum: AbsenceType, enumName: 'EAbsenceType' })
  @IsEnum(AbsenceType)
  @IsNotEmpty()
  type: AbsenceType;

  @ApiProperty()
  @IsDateString({ strict: true })
  @IsNotEmpty()
  dateFrom: string;

  @ApiProperty()
  @IsDateString({ strict: true })
  @IsNotEmpty()
  dateTo: string;

  @ApiProperty({ nullable: true, type: String })
  @IsNullable()
  @IsNotEmpty()
  @IsString()
  comment: string | null;
}

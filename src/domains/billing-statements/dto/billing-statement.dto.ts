import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsUUID, Max, Min } from 'class-validator';
import {
  MAX_VALUE_VALIDATION_MESSAGE,
  MIN_VALUE_VALIDATION_MESSAGE,
  NUMBER_VALIDATION_MESSAGE,
  UUID_VALIDATION_MESSAGE,
} from 'src/shared/lib/validation-messages';

export class BillingStatementDto {
  @ApiProperty({
    description: 'ID работника в КЭДО',
    type: 'string',
    format: 'uuid',
  })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE })
  employeeId: string;

  @ApiProperty({
    description: 'ID файла в КЭДО',
    type: 'string',
    format: 'uuid',
  })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE })
  fileId: string;

  @ApiProperty({
    description: 'Год',
    example: 2025,
  })
  @IsNumber({ allowNaN: false }, { message: NUMBER_VALIDATION_MESSAGE })
  @Min(1900, { message: MIN_VALUE_VALIDATION_MESSAGE })
  @Max(2100, { message: MAX_VALUE_VALIDATION_MESSAGE })
  year: number;

  @ApiProperty({
    description: 'Месяц 1-12',
    example: 9,
  })
  @IsNumber({ allowNaN: false }, { message: NUMBER_VALIDATION_MESSAGE })
  @Min(1, { message: MIN_VALUE_VALIDATION_MESSAGE })
  @Max(12, { message: MAX_VALUE_VALIDATION_MESSAGE })
  month: number;
}

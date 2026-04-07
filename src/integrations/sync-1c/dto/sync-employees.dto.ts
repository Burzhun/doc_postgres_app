import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsDateString, IsUUID, ValidateNested } from 'class-validator';

import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';
import {
  ARRAY_VALIDATION_MESSAGE,
  DATE_VALIDATION_MESSAGE_DETAILED,
  NESTED_VALIDATION_MESSAGE,
  UUID_VALIDATION_MESSAGE_DETAILED,
} from '../../../shared/lib/validation-messages';

export class Sync1cEmployeesListItem {
  @ApiProperty({
    description: 'ID сотрудника в 1С',
    type: 'string',
    format: 'uuid',
  })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE_DETAILED })
  id: string;

  @ApiProperty({
    description: 'ID организации в 1С',
    type: 'string',
    format: 'uuid',
  })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE_DETAILED })
  organizationId: string;

  @ApiProperty({
    description: 'ID отдела в 1С',
    type: 'string',
    format: 'uuid',
  })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE_DETAILED })
  departmentId: string;

  @ApiProperty({
    description: 'ID должности в 1С',
    type: 'string',
    format: 'uuid',
  })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE_DETAILED })
  positionId: string;

  @ApiProperty({
    description: 'ID физического лица в 1С',
    type: 'string',
    format: 'uuid',
  })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE_DETAILED })
  personId: string;

  @ApiProperty({
    description: 'Дата увольнения в формате YYYY-MM-DD',
    example: '2025-05-21',
    required: false,
    type: 'string',
    nullable: true,
  })
  @IsDateString({ strict: true }, { message: DATE_VALIDATION_MESSAGE_DETAILED })
  @IsNullable()
  dismissedDate: string | null;

  @ApiProperty({
    description: 'Дата приема на работу в формате YYYY-MM-DD',
    example: '2025-05-21',
    required: false,
    type: 'string',
    nullable: true,
  })
  @IsDateString({ strict: true }, { message: DATE_VALIDATION_MESSAGE_DETAILED })
  employmentDate: string | null;
}

export class Sync1cEmployeesListDto {
  @ApiProperty({
    description: 'Список сотрудников для синхронизации',
    type: [Sync1cEmployeesListItem],
  })
  @IsArray({ message: ARRAY_VALIDATION_MESSAGE })
  @ValidateNested({ each: true, message: NESTED_VALIDATION_MESSAGE })
  @Type(() => Sync1cEmployeesListItem)
  items: Sync1cEmployeesListItem[];
}

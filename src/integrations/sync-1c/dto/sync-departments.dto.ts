import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsNotEmpty, IsString, IsUUID, ValidateNested } from 'class-validator';

import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';
import {
  ARRAY_VALIDATION_MESSAGE,
  BOOL_VALIDATION_MESSAGE,
  EMPTY_VALIDATION_MESSAGE,
  NESTED_VALIDATION_MESSAGE,
  STRING_VALIDATION_MESSAGE,
  UUID_VALIDATION_MESSAGE_DETAILED,
} from '../../../shared/lib/validation-messages';

export class Sync1cDepartmentsListItem {
  @ApiProperty({
    description: 'ID отдела в 1C',
    type: 'string',
    format: 'uuid',
  })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE_DETAILED })
  id: string;

  @ApiProperty()
  @IsNotEmpty({ message: EMPTY_VALIDATION_MESSAGE })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  name: string;

  @ApiProperty()
  @IsBoolean({ message: BOOL_VALIDATION_MESSAGE })
  closed: boolean;

  @ApiProperty({
    description: 'ID организации в 1C',
    type: 'string',
    format: 'uuid',
  })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE_DETAILED })
  organizationId: string;

  @ApiProperty({
    description: 'ID родительского отдела в 1C (если есть)',
    type: 'string',
    format: 'uuid',
    nullable: true,
  })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE_DETAILED })
  @IsNullable()
  parentId: string | null;
}

export class Sync1cDepartmentsListDto {
  @ApiProperty({ type: Sync1cDepartmentsListItem, isArray: true })
  @IsArray({ message: ARRAY_VALIDATION_MESSAGE })
  @ValidateNested({ each: true, message: NESTED_VALIDATION_MESSAGE })
  @Type(() => Sync1cDepartmentsListItem)
  items: Sync1cDepartmentsListItem[];
}

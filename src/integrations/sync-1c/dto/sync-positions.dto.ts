import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsNotEmpty, IsString, IsUUID, ValidateNested } from 'class-validator';

import {
  EMPTY_VALIDATION_MESSAGE,
  NESTED_VALIDATION_MESSAGE,
  OBJECT_VALIDATION_MESSAGE,
  STRING_VALIDATION_MESSAGE,
  UUID_VALIDATION_MESSAGE_DETAILED,
} from '../../../shared/lib/validation-messages';

export class Sync1cPositionsListItem {
  @ApiProperty({
    description: 'ID должности в 1С',
    type: 'string',
    format: 'uuid',
  })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE_DETAILED })
  id: string;

  @ApiProperty()
  @IsNotEmpty({ message: EMPTY_VALIDATION_MESSAGE })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  name: string;
}

export class Sync1cPositionsListDto {
  @ApiProperty({ type: Sync1cPositionsListItem, isArray: true })
  @ValidateNested({ each: true, message: NESTED_VALIDATION_MESSAGE })
  @IsArray({ message: OBJECT_VALIDATION_MESSAGE })
  @Type(() => Sync1cPositionsListItem)
  items: Sync1cPositionsListItem[];
}

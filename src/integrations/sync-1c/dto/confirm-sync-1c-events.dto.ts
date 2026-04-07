import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsUUID } from 'class-validator';

import {
  ARRAY_VALIDATION_MESSAGE,
  UUID_VALIDATION_MESSAGE_DETAILED,
} from '../../../shared/lib/validation-messages';

export class ConfirmSync1cEventsDto {
  @ApiProperty({ description: 'Список ID событий для подтверждения' })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE_DETAILED, each: true })
  @IsArray({ message: ARRAY_VALIDATION_MESSAGE })
  ids: string[];
}

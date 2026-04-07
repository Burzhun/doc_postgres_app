import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsUUID } from 'class-validator';

import {
  ARRAY_VALIDATION_MESSAGE,
  UUID_VALIDATION_MESSAGE_DETAILED,
} from '../../../shared/lib/validation-messages';

export class ActivateIntegrationDto {
  @ApiProperty({
    description: 'Список ID организаций из 1С для активации интеграции',
    isArray: true,
    type: 'string',
    format: 'uuid',
  })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE_DETAILED, each: true })
  @IsArray({ message: ARRAY_VALIDATION_MESSAGE })
  activate: string[];

  @ApiProperty({
    description: 'Список ID организаций из 1С для деактивации организации',
    isArray: true,
    type: 'string',
    format: 'uuid',
  })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE_DETAILED, each: true })
  @IsArray({ message: ARRAY_VALIDATION_MESSAGE })
  deactivate: string[];
}

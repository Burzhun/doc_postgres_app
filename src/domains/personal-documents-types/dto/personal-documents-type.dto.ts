import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

import {
  EMPTY_VALIDATION_MESSAGE,
  MAX_LENGTH_VALIDATION_MESSAGE,
  MIN_LENGTH_VALIDATION_MESSAGE,
  STRING_VALIDATION_MESSAGE,
} from '../../../shared/lib/validation-messages';

export class CreatePersonalDocumentTypeDto {
  @ApiProperty()
  @MinLength(3, { message: MIN_LENGTH_VALIDATION_MESSAGE })
  @MaxLength(255, { message: MAX_LENGTH_VALIDATION_MESSAGE })
  @IsNotEmpty({ message: EMPTY_VALIDATION_MESSAGE })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  customName: string;
}

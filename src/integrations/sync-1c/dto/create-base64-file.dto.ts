import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

import {
  EMPTY_VALIDATION_MESSAGE,
  STRING_VALIDATION_MESSAGE,
} from '../../../shared/lib/validation-messages';

export class CreateBase64FileDto {
  @ApiProperty({ description: 'Данные файла в формате base64', type: 'string', format: 'base64' })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  data: string;

  @ApiProperty({ description: 'Наименование файла' })
  @IsNotEmpty({ message: EMPTY_VALIDATION_MESSAGE })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  filename: string;
}

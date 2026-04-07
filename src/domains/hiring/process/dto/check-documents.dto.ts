import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

import {
  ARRAY_VALIDATION_MESSAGE,
  UUID_VALIDATION_MESSAGE,
} from '../../../../shared/lib/validation-messages';

export enum CheckDocumentDecision {
  APPROVE = 'APPROVE',
  REJECT = 'REJECT',
}

export class CheckDocumentsDto {
  @ApiProperty({ enum: CheckDocumentDecision, enumName: 'ECheckDecision' })
  @IsEnum(CheckDocumentDecision)
  @IsNotEmpty()
  decision: CheckDocumentDecision;

  @ApiPropertyOptional({
    description: 'Список идентификаторов отклоненных личных документов',
    isArray: true,
    type: 'string',
    format: 'uuid',
  })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE, each: true })
  @IsArray({ message: ARRAY_VALIDATION_MESSAGE })
  @IsOptional()
  rejectedDocumentIds?: string[];

  @ApiPropertyOptional()
  @IsNotEmpty()
  @IsString()
  @MaxLength(1000)
  @IsOptional()
  comment?: string;
}

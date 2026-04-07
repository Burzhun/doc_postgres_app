import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsNotEmpty, IsString, IsUUID } from 'class-validator';

import { swaggerDateStringExample } from '../../../shared/constants/swagger-examples.constants';
import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';

export class AddDocumentInGroupDto {
  @ApiProperty({ example: swaggerDateStringExample })
  @IsDateString({ strict: true })
  date: string;

  @ApiProperty({ type: 'string', nullable: true })
  @IsNotEmpty()
  @IsString()
  @IsNullable()
  number: string | null;

  @ApiProperty()
  @IsUUID()
  documentTypeId: string;

  @ApiProperty()
  @IsUUID()
  fileId: string;
}

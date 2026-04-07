import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';

import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';
import {
  ARRAY_VALIDATION_MESSAGE,
  EMPTY_VALIDATION_MESSAGE,
  MAX_LENGTH_VALIDATION_MESSAGE,
  NESTED_VALIDATION_MESSAGE,
  STRING_VALIDATION_MESSAGE,
  UUID_VALIDATION_MESSAGE_DETAILED,
} from '../../../shared/lib/validation-messages';

export class Sync1cOrganizationsListItem {
  @ApiProperty({ description: 'Наименование организации', maxLength: 255 })
  @MaxLength(255, { message: MAX_LENGTH_VALIDATION_MESSAGE })
  @IsNotEmpty({ message: EMPTY_VALIDATION_MESSAGE })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  name: string;

  @ApiProperty({ description: 'Сокращенное наименование организации', maxLength: 255 })
  @MaxLength(255, { message: MAX_LENGTH_VALIDATION_MESSAGE })
  @IsNotEmpty({ message: EMPTY_VALIDATION_MESSAGE })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  shortName: string;

  @ApiProperty({ description: 'ИНН организации (10 или 12 символов)' })
  @Matches(/^(\d{10}|\d{12})$/, { message: 'ИНН должен содержать 10 или 12 цифр' })
  @IsNotEmpty({ message: EMPTY_VALIDATION_MESSAGE })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  inn: string;

  @ApiProperty({ description: 'КПП организации (9 символов)' })
  @Matches(/^\d{9}$/, { message: 'КПП должен содержать 9 цифр' })
  @IsNotEmpty({ message: EMPTY_VALIDATION_MESSAGE })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  kpp: string;

  @ApiProperty({ description: 'ОГРН организации (до 15 символов)' })
  @MaxLength(15, { message: MAX_LENGTH_VALIDATION_MESSAGE })
  @IsNotEmpty({ message: EMPTY_VALIDATION_MESSAGE })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  ogrn: string;

  @ApiProperty({
    description: 'Адрес организации, если есть (до 255 символов)',
    type: 'string',
    nullable: true,
  })
  @MaxLength(255, { message: MAX_LENGTH_VALIDATION_MESSAGE })
  @IsNotEmpty({ message: EMPTY_VALIDATION_MESSAGE })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  @IsNullable()
  address: string | null;

  @ApiProperty({
    description: 'Код региона, если есть (2 символа)',
    example: '01',
    type: 'string',
    nullable: true,
  })
  @MaxLength(2, { message: MAX_LENGTH_VALIDATION_MESSAGE })
  @IsNotEmpty({ message: EMPTY_VALIDATION_MESSAGE })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  @IsNullable()
  regionCode: string | null;

  @ApiProperty({
    description: 'ID руководителя организации (физ. лицо) в 1С',
    type: 'string',
    format: 'uuid',
    nullable: true,
  })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE_DETAILED })
  @IsNullable()
  topManagerId: string | null;

  @ApiProperty({
    description: 'ID родительской организации в 1С (если есть)',
    type: 'string',
    format: 'uuid',
    nullable: true,
  })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE_DETAILED })
  @IsOptional()
  parentId?: string | null;

  @ApiProperty({ description: 'ID организации в 1С', type: 'string', format: 'uuid' })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE_DETAILED })
  id: string;
}

export class Sync1cOrganizationsListDto {
  @ApiProperty({
    type: [Sync1cOrganizationsListItem],
  })
  @ValidateNested({ each: true, message: NESTED_VALIDATION_MESSAGE })
  @IsArray({ message: ARRAY_VALIDATION_MESSAGE })
  @Type(() => Sync1cOrganizationsListItem)
  items: Sync1cOrganizationsListItem[];
}

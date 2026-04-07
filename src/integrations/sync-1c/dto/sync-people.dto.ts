import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsDateString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';

import { Gender } from '../../../domains/people/people.constants';
import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';
import {
  ARRAY_VALIDATION_MESSAGE,
  DATE_VALIDATION_MESSAGE_DETAILED,
  EMAIL_VALIDATION_MESSAGE_DETAILED,
  EMPTY_VALIDATION_MESSAGE,
  ENUM_VALIDATION_MESSAGE,
  MAX_LENGTH_VALIDATION_MESSAGE,
  NESTED_VALIDATION_MESSAGE,
  STRING_VALIDATION_MESSAGE,
  UUID_VALIDATION_MESSAGE_DETAILED,
} from '../../../shared/lib/validation-messages';

export class Sync1cPeopleListItem {
  @ApiProperty({
    description: 'ID физического лица в 1С',
    type: 'string',
    format: 'uuid',
  })
  @IsUUID('all', { message: UUID_VALIDATION_MESSAGE_DETAILED })
  id: string;

  @ApiProperty({
    description: 'Имя',
    maxLength: 255,
  })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  @IsNotEmpty({ message: EMPTY_VALIDATION_MESSAGE })
  @MaxLength(255, { message: MAX_LENGTH_VALIDATION_MESSAGE })
  firstName: string;

  @ApiProperty({
    description: 'Фамилия',
    maxLength: 255,
  })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  @IsNotEmpty({ message: EMPTY_VALIDATION_MESSAGE })
  @MaxLength(255, { message: MAX_LENGTH_VALIDATION_MESSAGE })
  lastName: string;

  @ApiProperty({
    description: 'Отчество',
    maxLength: 255,
    nullable: true,
    type: 'string',
  })
  @MaxLength(255, { message: MAX_LENGTH_VALIDATION_MESSAGE })
  @IsNotEmpty({ message: EMPTY_VALIDATION_MESSAGE })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  @IsOptional()
  patronymic?: string | null;

  @ApiProperty({
    description: 'Номер телефона в международном формате',
    example: '+79001234567',
    nullable: true,
  })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  @IsNotEmpty({ message: EMPTY_VALIDATION_MESSAGE })
  @Matches(/^\+7[0-9]{10}$/, {
    message:
      'Некорректный формат телефона, должен быть в международном формате (например: +791234567890)',
  })
  @IsNullable()
  phoneNumber: string | null;

  @ApiProperty({
    description: 'Email',
    example: 'test@example.com',
    maxLength: 255,
    nullable: true,
  })
  @IsEmail(undefined, { message: EMAIL_VALIDATION_MESSAGE_DETAILED })
  @MaxLength(255, { message: MAX_LENGTH_VALIDATION_MESSAGE })
  @IsNullable()
  email: string | null;

  @ApiProperty({
    description: 'Серия паспорта',
  })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  @Length(4, 4, { message: 'Серия паспорта должна содержать 4 символа' })
  passportSeries: string;

  @ApiProperty({
    description: 'Номер паспорта',
  })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  @Length(6, 6, { message: 'Номер паспорта должен содержать 6 символов' })
  passportNumber: string;

  @ApiProperty({
    description: 'ИНН',
  })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  @Matches(/^(\d{10}|\d{12})$/, {
    message: 'ИНН должен содержать 10 или 12 цифр',
  })
  inn: string;

  @ApiProperty({
    description: 'СНИЛС',
    example: '12345678901',
  })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  @Length(11, 11, { message: 'СНИЛС должен содержать 11 цифр' })
  snils: string;

  @ApiProperty({
    description: 'Пол',
    enum: Gender,
    enumName: 'EGender',
    nullable: true,
  })
  @IsEnum(Gender, { message: ENUM_VALIDATION_MESSAGE })
  @IsOptional()
  @IsNullable()
  gender?: Gender | null;

  @ApiProperty({
    description: 'Дата рождения в формате YYYY-MM-DD',
    example: '1990-01-01',
  })
  @IsDateString({ strict: true }, { message: DATE_VALIDATION_MESSAGE_DETAILED })
  birthDate: string;

  @ApiProperty({
    description: 'Кем выдан паспорт',
    example: 'ОТДЕЛОМ УФМС РОССИИ',
    maxLength: 200,
  })
  @IsNotEmpty({ message: EMPTY_VALIDATION_MESSAGE })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  @MaxLength(200, { message: MAX_LENGTH_VALIDATION_MESSAGE })
  issuer: string;

  @ApiProperty({
    description: 'Дата выдачи паспорта в формате YYYY-MM-DD',
    example: '2010-01-01',
  })
  @IsDateString({ strict: true }, { message: DATE_VALIDATION_MESSAGE_DETAILED })
  issueDate: string;

  @ApiProperty({
    description: 'Код подразделения',
    example: '123456',
  })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  @Length(6, 6, { message: 'Код подразделения должен содержать 6 символов' })
  departmentCode: string;

  @ApiProperty({
    description: 'Место рождения',
    example: 'г. Москва',
    maxLength: 150,
  })
  @IsNotEmpty({ message: EMPTY_VALIDATION_MESSAGE })
  @IsString({ message: STRING_VALIDATION_MESSAGE })
  @MaxLength(150, { message: MAX_LENGTH_VALIDATION_MESSAGE })
  birthPlace: string;
}

export class Sync1cPeopleListDto {
  @ApiProperty({
    description: 'Список физических лиц',
    type: [Sync1cPeopleListItem],
  })
  @IsArray({ message: ARRAY_VALIDATION_MESSAGE })
  @ValidateNested({ each: true, message: NESTED_VALIDATION_MESSAGE })
  @Type(() => Sync1cPeopleListItem)
  items: Sync1cPeopleListItem[];
}

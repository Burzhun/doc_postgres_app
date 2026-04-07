import { Optional } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEmail,
  IsNotEmpty,
  IsObject,
  IsPhoneNumber,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';

class RegisterSpacePersonDto {
  @ApiProperty({ description: 'Имя' })
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty({ description: 'Фамилия' })
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiProperty({ type: String, description: 'Отчество (если есть)', nullable: true })
  @IsString()
  @IsNotEmpty()
  @Optional()
  @IsNullable()
  patronymic?: string | null;

  @ApiProperty({ description: 'Номер телефона' })
  @IsPhoneNumber('RU')
  phoneNumber: string;

  @ApiProperty({ description: 'Email' })
  @IsEmail()
  email: string;

  @ApiProperty({ description: 'Пароль' })
  @MinLength(8)
  @Matches(/[0-9]/)
  @Matches(/[a-zA-Z]/)
  password: string;

  @ApiProperty()
  @MaxLength(12)
  @MinLength(10)
  @IsString()
  @IsNotEmpty()
  inn: string;

  @ApiProperty()
  @MaxLength(11)
  @MinLength(11)
  @IsString()
  @IsNotEmpty()
  snils: string;

  @ApiProperty()
  @MaxLength(4)
  @MinLength(4)
  @IsString()
  @IsNotEmpty()
  passportSeries: string;

  @ApiProperty()
  @MaxLength(6)
  @MinLength(6)
  @IsString()
  @IsNotEmpty()
  passportNumber: string;

  @ApiProperty({ type: Date, nullable: true })
  @IsDateString({ strict: true })
  @IsNullable()
  birthDate: Date | null;

  @ApiProperty()
  @MaxLength(200)
  @IsString()
  @IsNotEmpty()
  issuer: string;

  @ApiProperty({ type: Date })
  @IsDateString({ strict: true })
  @IsNullable()
  issueDate: Date | null;

  @ApiProperty()
  @MaxLength(6)
  @IsString()
  @IsNotEmpty()
  departmentCode: string;

  @ApiProperty()
  @MaxLength(150)
  @IsString()
  @IsNotEmpty()
  birthPlace: string;
}

export class RegisterSpaceDto {
  @ApiProperty({ description: 'Название пространства' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: 'Данные физ. лица' })
  @Type(() => RegisterSpacePersonDto)
  @ValidateNested()
  @IsObject()
  person: RegisterSpacePersonDto;
}

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDate,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';
import { Gender } from '../people.constants';

export class CreatePersonDto {
  @ApiProperty({ description: 'Имя' })
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty({ description: 'Фамилия' })
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiProperty({ description: 'Отчество (если есть)' })
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  @IsNullable()
  patronymic?: string | null;

  @ApiPropertyOptional({ enum: Gender, enumName: 'EGender', nullable: true })
  @IsEnum(Gender)
  @IsOptional()
  gender?: Gender | null;

  @ApiProperty({ description: 'Номер телефона' })
  @IsString()
  @IsNotEmpty()
  phoneNumber: string;

  @ApiProperty({ description: 'Email' })
  @IsEmail()
  email: string;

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

  @ApiProperty({ type: Date })
  @IsDate()
  @IsNullable()
  birthDate: Date | null;

  @ApiProperty()
  @MaxLength(200)
  @IsString()
  @IsNotEmpty()
  issuer: string;

  @ApiProperty({ type: Date })
  @IsDate()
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

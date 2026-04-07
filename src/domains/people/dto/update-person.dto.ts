import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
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

export class UpdatePersonDto {
  @ApiPropertyOptional()
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  firstName?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  lastName?: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsString()
  @IsNotEmpty()
  @IsNullable()
  @IsOptional()
  patronymic?: string | null;

  @ApiPropertyOptional()
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  phoneNumber?: string;

  @ApiPropertyOptional()
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiPropertyOptional()
  @MaxLength(4)
  @MinLength(4)
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  passportSeries?: string;

  @ApiPropertyOptional()
  @MaxLength(6)
  @MinLength(6)
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  passportNumber?: string;

  @ApiPropertyOptional()
  @MaxLength(12)
  @MinLength(10)
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  inn?: string;

  @ApiPropertyOptional()
  @MaxLength(11)
  @MinLength(11)
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  snils?: string;

  @ApiPropertyOptional({ enum: Gender, enumName: 'EGender', nullable: true })
  @IsEnum(Gender)
  @IsOptional()
  gender?: Gender;

  @ApiPropertyOptional({ type: Date })
  @IsDateString()
  @IsOptional()
  birthDate?: string;

  @ApiPropertyOptional()
  @MaxLength(200)
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  issuer?: string;

  @ApiPropertyOptional({ type: Date })
  @IsDateString()
  @IsOptional()
  issueDate?: string;

  @ApiPropertyOptional()
  @MaxLength(6)
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  departmentCode?: string;

  @ApiPropertyOptional()
  @MaxLength(150)
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  birthPlace?: string;
}

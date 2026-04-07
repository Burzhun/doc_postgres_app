import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsDateString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsPhoneNumber,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';
import { Gender } from '../../people/people.constants';

class CreatePersonAsEmployeeDtoEmployeeItem {
  @ApiProperty()
  @IsUUID()
  organizationId: string;

  @ApiProperty()
  @IsUUID()
  departmentId: string;

  @ApiProperty()
  @IsUUID()
  positionId: string;
}

export class CreatePersonAsEmployeeDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiProperty({ nullable: true, type: String })
  @IsString()
  @IsNotEmpty()
  @IsNullable()
  patronymic: string | null;

  @ApiProperty({ enum: Gender, enumName: 'EGender' })
  @IsEnum(Gender)
  gender: Gender;

  @ApiProperty({ nullable: true, type: Date })
  @IsDateString()
  @IsNullable()
  birthdate: Date | null;

  @ApiProperty()
  @MinLength(4)
  @MaxLength(4)
  @IsString()
  @IsNotEmpty()
  passportSeries: string;

  @ApiProperty()
  @MinLength(6)
  @MaxLength(6)
  @IsString()
  @IsNotEmpty()
  passportNumber: string;

  @ApiProperty()
  @MinLength(11)
  @MaxLength(11)
  @IsString()
  @IsNotEmpty()
  snils: string;

  @ApiProperty()
  @MinLength(12)
  @MaxLength(12)
  @IsString()
  @IsNotEmpty()
  inn: string;

  @ApiProperty()
  @IsPhoneNumber('RU')
  phoneNumber: string;

  @ApiProperty()
  @IsEmail()
  email: string;

  @ApiProperty()
  @MaxLength(200)
  @IsString()
  @IsNotEmpty()
  issuer: string;

  @ApiProperty({ type: Date })
  @IsDateString()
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

  @ApiProperty({ type: CreatePersonAsEmployeeDtoEmployeeItem, isArray: true })
  @Type(() => CreatePersonAsEmployeeDtoEmployeeItem)
  @IsArray()
  @ValidateNested()
  employees: CreatePersonAsEmployeeDtoEmployeeItem[];
}

import { IsFile, MemoryStoredFile } from 'nestjs-form-data';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { IsNullable } from 'src/shared/decorators/is-nullable.decorator';

import { departmentCodeRegExp, passportPoaRegExp, snilsRegExp } from '../../../shared/lib/regexp';

class PoasManagerDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  id?: string;

  @ApiProperty()
  @IsUUID()
  personId: string;

  @ApiPropertyOptional()
  @IsDateString()
  @IsNotEmpty()
  @IsOptional()
  birthDate?: string;

  @ApiProperty()
  @MaxLength(12)
  @MinLength(10)
  @IsString()
  @IsNotEmpty()
  inn: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  @ValidateIf((o) => o.inn.length === 10)
  @MaxLength(12)
  @MinLength(10)
  @IsString()
  @IsNullable()
  @IsOptional()
  innFiz?: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  @ValidateIf((o) => o.inn.length === 10)
  @MaxLength(9)
  @MinLength(9)
  @IsString()
  @IsNullable()
  @IsOptional()
  kpp?: string | null;

  @ApiPropertyOptional()
  @MaxLength(15)
  @MinLength(13)
  @IsString()
  @IsOptional()
  ogrn?: string;

  @ApiPropertyOptional()
  @Matches(snilsRegExp, { message: 'СНИЛС должен быть в формате 123-123-123 12' })
  @IsString()
  @ValidateIf((o) => o.inn.length === 10)
  @IsOptional()
  snilsFiz?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  orgnizationName?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  position?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  patronymic?: string;

  @ApiProperty({ type: String })
  @IsString()
  @IsOptional()
  address: string;

  @ApiProperty({ type: String })
  @IsString()
  @IsOptional()
  regionCode: string;
}

class PoasEmployeeDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  id?: string;

  @ApiProperty()
  @MaxLength(12)
  @MinLength(10)
  @IsString()
  @IsNotEmpty()
  inn: string;

  @ApiProperty()
  @Matches(snilsRegExp, { message: 'СНИЛС должен быть в формате "123-123-123 12"' })
  @IsString()
  @IsNotEmpty()
  snils: string;

  @ApiProperty()
  @Matches(passportPoaRegExp, { message: 'Паспортные данные должны быть в формате "12 34 456789"' })
  @IsString()
  @IsNotEmpty()
  passportData: string;

  @ApiProperty()
  @Matches(departmentCodeRegExp, { message: 'Код отделения должен быть в формате "123-123"' })
  @IsString()
  @IsNotEmpty()
  departmentCode: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  issuer: string;

  @ApiProperty()
  @IsDateString()
  @IsNotEmpty()
  issueDate: string;

  @ApiProperty()
  @IsDateString()
  @IsNotEmpty()
  birthDate: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  position: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  patronymic?: string;
}

export class CreatePoaDto {
  @ApiProperty({ type: PoasManagerDto })
  @Type(() => PoasManagerDto)
  @ValidateNested()
  manager: PoasManagerDto;

  @ApiProperty({ type: PoasEmployeeDto })
  @Type(() => PoasEmployeeDto)
  @ValidateNested()
  employee: PoasEmployeeDto;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  poaNumber?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  empowerment: string;

  @ApiProperty()
  @IsDateString()
  @IsNotEmpty()
  startDate: string;

  @ApiProperty()
  @IsDateString()
  @IsNotEmpty()
  endDate: string;

  @ApiProperty()
  @IsBoolean()
  fns: boolean;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  internalNumber: string;

  @ApiProperty()
  @IsBoolean()
  transferable: boolean;

  @ApiProperty()
  @IsBoolean()
  isOrganizationIp: boolean;
}

export class UploadFileDto {
  @ApiProperty({ type: 'string', format: 'binary' })
  @IsFile()
  poaFile: MemoryStoredFile;

  @ApiPropertyOptional({ type: 'string', format: 'binary' })
  @IsFile()
  signFile?: MemoryStoredFile;
}

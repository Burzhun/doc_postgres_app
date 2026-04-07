import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Gender } from 'src/domains/people/people.constants';

import { swaggerUUIDExample } from '../../../../shared/constants/swagger-examples.constants';
import { IsNullable } from '../../../../shared/decorators/is-nullable.decorator';
import { NotifyChannel } from '../entities/hiring-process.entity';

export class UpdateHiringProcessDto {
  // === Данные процесса ===

  @ApiPropertyOptional({ example: swaggerUUIDExample, description: 'UUID организации' })
  @IsUUID()
  @IsOptional()
  organizationId?: string;

  @ApiPropertyOptional({
    example: swaggerUUIDExample,
    description: 'UUID ответственного физ. лица',
  })
  @IsUUID()
  @IsOptional()
  responsiblePersonId?: string;

  @ApiPropertyOptional({ example: swaggerUUIDExample })
  @IsUUID()
  @IsOptional()
  departmentId?: string;

  @ApiPropertyOptional({ example: swaggerUUIDExample })
  @IsUUID()
  @IsOptional()
  positionId?: string;

  @ApiPropertyOptional()
  @IsDateString({ strict: true })
  @IsOptional()
  startDate?: string;

  @ApiPropertyOptional({ enum: NotifyChannel, enumName: 'ENotifyChannel' })
  @IsEnum(NotifyChannel)
  @IsOptional()
  notifyChannel?: NotifyChannel;

  // === ФИО и контакты ===

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(255)
  @IsOptional()
  lastName?: string;

  @ApiPropertyOptional()
  @MaxLength(255)
  @IsString()
  @IsOptional()
  firstName?: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  @MaxLength(255)
  @IsString()
  @IsNullable()
  @IsOptional()
  patronymic?: string | null;

  @ApiPropertyOptional({ description: 'Нет отчества' })
  @IsBoolean()
  @IsOptional()
  noPatronymic?: boolean;

  @ApiPropertyOptional()
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiPropertyOptional()
  @MaxLength(20)
  @IsString()
  @IsOptional()
  phone?: string;

  // === Персональные данные кандидата ===

  @ApiPropertyOptional()
  @IsDateString({ strict: true })
  @IsOptional()
  birthDate?: string;

  @ApiPropertyOptional({ enum: Gender, enumName: 'EGender', description: 'Пол' })
  @IsEnum(Gender)
  @IsOptional()
  gender?: Gender;

  @ApiPropertyOptional()
  @MaxLength(4)
  @MinLength(4)
  @IsString()
  @IsOptional()
  passportSeries?: string;

  @ApiPropertyOptional()
  @MaxLength(6)
  @MinLength(6)
  @IsString()
  @IsOptional()
  passportNumber?: string;

  @ApiPropertyOptional()
  @MaxLength(12)
  @MinLength(10)
  @IsString()
  @IsOptional()
  inn?: string;

  @ApiPropertyOptional()
  @MaxLength(11)
  @MinLength(11)
  @IsString()
  @IsOptional()
  snils?: string;

  @ApiPropertyOptional()
  @MaxLength(200)
  @IsString()
  @IsOptional()
  issuer?: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsDateString({ strict: true })
  @IsNullable()
  @IsOptional()
  issueDate?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  @MaxLength(6)
  @IsString()
  @IsNullable()
  @IsOptional()
  departmentCode?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  @MaxLength(150)
  @IsString()
  @IsNullable()
  @IsOptional()
  birthPlace?: string | null;
}

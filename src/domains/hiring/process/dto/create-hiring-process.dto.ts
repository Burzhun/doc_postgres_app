import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

import { swaggerUUIDExample } from '../../../../shared/constants/swagger-examples.constants';
import { IsNullable } from '../../../../shared/decorators/is-nullable.decorator';
import { NotifyChannel } from '../entities/hiring-process.entity';

export class CreateHiringProcessDto {
  @ApiProperty({ example: swaggerUUIDExample, description: 'UUID организации' })
  @IsNotEmpty()
  @IsUUID()
  organizationId: string;

  @ApiProperty({ example: swaggerUUIDExample, description: 'UUID ответственного физ. лица' })
  @IsUUID()
  responsiblePersonId: string;

  @ApiProperty({ example: swaggerUUIDExample })
  @IsNotEmpty()
  @IsUUID()
  departmentId: string;

  @ApiProperty({ example: swaggerUUIDExample })
  @IsNotEmpty()
  @IsUUID()
  positionId: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsDateString({ strict: true })
  startDate: string;

  @ApiProperty({ enum: NotifyChannel, enumName: 'ENotifyChannel' })
  @IsEnum(NotifyChannel)
  @IsNotEmpty()
  notifyChannel: NotifyChannel;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  lastName: string;

  @ApiProperty()
  @IsNotEmpty()
  @MaxLength(255)
  @IsString()
  firstName: string;

  @ApiProperty({ type: String, nullable: true })
  @MaxLength(255)
  @IsString()
  @IsNullable()
  patronymic: string | null;

  @ApiProperty({ description: 'Нет отчества' })
  @IsBoolean()
  noPatronymic: boolean;

  @ApiProperty()
  @IsNotEmpty()
  @IsEmail()
  email: string;

  @ApiProperty()
  @IsNotEmpty()
  @MaxLength(20)
  @IsString()
  phone: string;
}

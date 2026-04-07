import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsDateString, IsUUID, ValidateNested } from 'class-validator';

import { swaggerUUIDExample } from '../../../shared/constants/swagger-examples.constants';
import { CompactTemplateFieldDto } from '../../template-fields/dto/template-field.dto';

export class CreateApplicationFileDto {
  @ApiProperty({ example: swaggerUUIDExample })
  @IsUUID()
  employeeId: string;

  @ApiProperty({ type: Date })
  @IsDateString({ strict: true })
  date: string;

  @ApiProperty({ example: swaggerUUIDExample })
  @IsUUID()
  applicationTypeId: string;

  @ApiProperty({ type: CompactTemplateFieldDto, isArray: true })
  @ValidateNested({ each: true })
  @Type(() => CompactTemplateFieldDto)
  @IsArray()
  templateFields: CompactTemplateFieldDto[];
}

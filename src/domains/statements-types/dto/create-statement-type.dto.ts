import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsNotEmpty, IsString, IsUUID, ValidateNested } from 'class-validator';

import { swaggerUUIDExample } from '../../../shared/constants/swagger-examples.constants';
import { TemplateFieldDto } from '../../template-fields/dto/template-field.dto';

export class CreateStatementTypeDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty()
  @IsBoolean()
  active: boolean;

  @ApiProperty({ example: swaggerUUIDExample })
  @IsUUID()
  requestTemplateFileId: string;

  @ApiProperty({ type: TemplateFieldDto, isArray: true })
  @ValidateNested({ each: true })
  @Type(() => TemplateFieldDto)
  @IsArray()
  templateFields: TemplateFieldDto[];
}

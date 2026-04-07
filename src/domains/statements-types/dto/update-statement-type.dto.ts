import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsOptional, IsString, IsUUID, ValidateNested } from 'class-validator';

import { swaggerUUIDExample } from '../../../shared/constants/swagger-examples.constants';
import { TemplateFieldDto } from '../../template-fields/dto/template-field.dto';

export class UpdateStatementTypeDto {
  @ApiProperty()
  @IsOptional()
  @IsString()
  name: string;

  @ApiProperty()
  @IsOptional()
  @IsBoolean()
  active: boolean;

  @ApiProperty({ example: swaggerUUIDExample })
  @IsOptional()
  @IsUUID()
  requestTemplateFileId: string;

  @ApiPropertyOptional({ type: TemplateFieldDto, isArray: true })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => TemplateFieldDto)
  @IsArray()
  templateFields?: TemplateFieldDto[];
}

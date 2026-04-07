import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  Validate,
} from 'class-validator';
import { templateFieldKeyRegExp } from 'src/shared/lib/regexp';

import { IsTemplateFieldValue } from '../../applications/decorators/is-template-field-value.decorator';
import { TemplateFieldType } from '../entities/template-field.entity';

export class CompactTemplateFieldDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  key: string;

  @ApiProperty()
  @Validate(IsTemplateFieldValue)
  value: string | number | boolean;
}

export class TemplateFieldDto {
  @ApiProperty({ enum: TemplateFieldType, enumName: 'ETemplateFieldType' })
  @IsEnum(TemplateFieldType)
  type: TemplateFieldType;

  @ApiProperty()
  @MaxLength(255)
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty()
  @MaxLength(255)
  @Matches(templateFieldKeyRegExp)
  @IsNotEmpty()
  @IsString()
  key: string;

  @ApiProperty()
  @IsBoolean()
  required: boolean;

  @ApiProperty()
  @Min(0)
  @IsInt()
  order: number;

  @ApiPropertyOptional()
  @IsNotEmpty({ each: true })
  @IsString({ each: true })
  @IsArray()
  @IsOptional()
  options?: string[];
}

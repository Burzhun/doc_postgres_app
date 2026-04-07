import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { TemplateFieldType } from '../entities/template-field.entity';

export class TemplateFieldResponse {
  @Expose()
  @ApiProperty({ enum: TemplateFieldType, enumName: 'ETemplateFieldType' })
  type: TemplateFieldType;

  @Expose()
  @ApiProperty()
  name: string;

  @Expose()
  @ApiProperty()
  key: string;

  @Expose()
  @ApiProperty()
  required: boolean;

  @Expose()
  @ApiProperty()
  order: number;

  @Expose()
  @ApiProperty({ type: 'string', isArray: true })
  @Type(() => String)
  options: string[];
}

import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { FileResponse } from '../../../files/responses/file.response';
import { swaggerDateTimeStringExample } from '../../../shared/constants/swagger-examples.constants';
import { TemplateFieldResponse } from '../../template-fields/responses/template-field.response';

export class StatementTypeListItemResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  name: string;

  @Expose()
  @ApiProperty()
  active: boolean;

  @Expose()
  @ApiProperty()
  system: boolean;

  @Expose()
  @ApiProperty({ type: FileResponse, nullable: true })
  @Type(() => FileResponse)
  requestTemplateFile: FileResponse | null;

  @Expose()
  @ApiProperty({ type: TemplateFieldResponse, isArray: true })
  @Type(() => TemplateFieldResponse)
  templateFields: TemplateFieldResponse[];

  @Expose()
  @ApiProperty({ example: swaggerDateTimeStringExample })
  createdAt: Date;

  @Expose()
  @ApiProperty({ example: swaggerDateTimeStringExample })
  updatedAt: Date;
}

import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

import {
  swaggerDateTimeStringExample,
  swaggerUUIDExample,
} from '../../../shared/constants/swagger-examples.constants';

export class Sync1cEventResponse {
  @ApiProperty({ description: 'ID события', type: 'string', format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty({ description: 'Тип события', example: 'document.rejected' })
  type: string;

  @ApiProperty({
    description: 'Полезная нагрузка события',
    type: 'object',
    additionalProperties: true,
    example: {
      id: swaggerUUIDExample,
      reason: 'Причина отклонения документа сотрудником',
    },
    nullable: true,
  })
  @Expose()
  payload: any;

  @ApiProperty({
    description: 'Дата и время создания события',
    example: swaggerDateTimeStringExample,
  })
  @Expose()
  createdAt: Date;
}

import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

import {
  swaggerDateTimeStringExample,
  swaggerUUIDExample,
} from '../../../shared/constants/swagger-examples.constants';

export class SpaceResponse {
  @Expose()
  @ApiProperty({ name: 'Идентификатор', example: swaggerUUIDExample })
  id: string;

  @Expose()
  @ApiProperty({ name: 'Название пространства' })
  name: string;

  @Expose()
  @ApiProperty({ name: 'Дата и время создания', example: swaggerDateTimeStringExample })
  createdAt: Date;

  @Expose()
  @ApiProperty({
    name: 'Дата и время последнего обновления',
    example: swaggerDateTimeStringExample,
  })
  updatedAt: Date;

  constructor(v: SpaceResponse) {
    Object.assign(this, v);
  }
}

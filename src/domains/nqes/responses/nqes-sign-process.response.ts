import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

import { NqesSignProcessStatus } from '../entities/nqes-sign-process.entity';

export class NqesSignProcessResponse {
  @ApiProperty({ type: 'string', format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty({ enum: NqesSignProcessStatus, enumName: 'ENqesSignProcessStatus' })
  @Expose()
  status: NqesSignProcessStatus;

  @ApiProperty({ type: 'string', nullable: true })
  @Expose()
  token: string | null;

  @ApiProperty({ type: 'string', nullable: true })
  @Expose()
  error: string | null;
}

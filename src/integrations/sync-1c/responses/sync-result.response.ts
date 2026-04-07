import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class SyncResultResponse {
  @Expose()
  @ApiProperty()
  created: number;

  @Expose()
  @ApiProperty()
  updated: number;
}

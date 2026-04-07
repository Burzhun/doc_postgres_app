import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class PositionResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  name: string;
}

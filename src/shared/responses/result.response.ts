import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class ResultResponse {
  @Expose()
  @ApiProperty()
  result: boolean;
}

import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class ConfirmSync1cEventsResponse {
  @ApiProperty({ description: 'Количество подтвержденных событий', example: 2 })
  @Expose()
  count: number;
}

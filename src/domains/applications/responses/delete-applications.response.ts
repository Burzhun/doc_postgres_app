import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class DeleteApplicationsResponse {
  @Expose()
  @ApiProperty()
  affected: number;
}

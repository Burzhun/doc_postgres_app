import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class DeleteDocumentsResponse {
  @Expose()
  @ApiProperty()
  affected: number;
}

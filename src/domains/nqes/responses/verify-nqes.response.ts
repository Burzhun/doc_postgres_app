import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class VerifyNqesResponse {
  @ApiProperty()
  @Expose()
  correct: boolean;

  @ApiProperty({ type: String, nullable: true })
  @Expose()
  comment: string | null;
}

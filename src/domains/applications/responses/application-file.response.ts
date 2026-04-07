import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

export class ApplicationFileResponse {
  @Expose()
  @ApiProperty({ type: Buffer })
  @Type(() => Buffer)
  fileBuffer: Buffer;
}

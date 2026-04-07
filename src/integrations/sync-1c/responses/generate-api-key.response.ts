import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class GenerateApiKeyResponse {
  @Expose()
  @ApiProperty()
  apiKey: string;
}

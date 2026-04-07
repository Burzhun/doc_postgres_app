import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class RefreshResponse {
  @Expose()
  @ApiProperty()
  accessToken: string;

  constructor(token: string) {
    this.accessToken = token;
  }
}

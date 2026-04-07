import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class LoginResponse {
  @Expose()
  @ApiProperty()
  result: boolean;

  @Expose()
  @ApiProperty()
  spaceId: string;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  activeHiringProcessId: string | null;
}

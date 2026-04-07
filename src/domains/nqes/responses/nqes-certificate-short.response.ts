import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class NqesCertificateShortResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({ type: Date })
  validFrom: string;

  @Expose()
  @ApiProperty({ type: Date })
  validTo: string;
}

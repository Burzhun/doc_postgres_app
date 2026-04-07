import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

@Expose()
export class NqesCertificateResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  personId: string;

  @ApiProperty()
  holderFirstName: string;

  @ApiProperty()
  holderLastName: string;

  @ApiProperty({ type: String, nullable: true })
  holderPatronymic: string | null;

  @ApiProperty()
  thumbprint: string;

  @ApiProperty()
  validFrom: Date;

  @ApiProperty()
  validTo: Date;

  @ApiProperty()
  printFormFileId: string;

  @ApiProperty()
  signedPrintFormFileId: string;

  @ApiProperty()
  sendPrintFormRequired: boolean;
}

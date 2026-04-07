import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class MintrudDocumentTypeResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  code: string;

  @Expose()
  @ApiProperty()
  name: string;

  @Expose()
  @ApiProperty()
  substitutorCreationHintEnabled: boolean;

  @Expose()
  @ApiProperty()
  signingByEmployeeSesEnabled: boolean;
}

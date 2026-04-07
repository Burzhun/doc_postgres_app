import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { MintrudDocumentTypeResponse } from '../../mintrud-documents-types/responses/mintrud-document-type.response';

export class DocumentTypeResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  externalId: string | null;

  @Expose()
  @ApiProperty()
  name: string;

  @Expose()
  @ApiProperty()
  signingByEmployeeSesEnabled: boolean;

  @Expose()
  @ApiProperty()
  substitutorCreationHintEnabled: boolean;

  @Expose()
  @ApiProperty()
  visible: boolean;

  @Expose()
  @ApiProperty({ type: MintrudDocumentTypeResponse })
  @Type(() => MintrudDocumentTypeResponse)
  mintrudDocumentType: MintrudDocumentTypeResponse;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  defaultRouteTemplateId: string | null;
}

export class DocumentTypeCompactResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  name: string;
}

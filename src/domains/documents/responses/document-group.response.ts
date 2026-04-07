import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { DocumentTypeCompactResponse } from '../../documents-types/responses/document-type.response';
import { OrganizationCompactResponse } from '../../organizations/responses/organization.response';
import { DocumentStatus } from '../entities/document.entity';

export class DocumentGroupDocumentsItemResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  date: string;

  @Expose()
  @ApiProperty({ type: 'string', nullable: true })
  number: string | null;

  @Expose()
  @ApiProperty({ enum: DocumentStatus, enumName: 'EDocumentStatus' })
  status: DocumentStatus;

  @Expose()
  @ApiProperty({ type: () => DocumentTypeCompactResponse })
  @Type(() => DocumentTypeCompactResponse)
  documentType: DocumentTypeCompactResponse;
}

export class DocumentGroupResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  name: string;

  @Expose()
  @ApiProperty()
  date: string;

  @ApiProperty({ type: String, nullable: true })
  @Expose()
  hiringProcessId: string | null;

  @Expose()
  @ApiProperty({ type: () => OrganizationCompactResponse })
  @Type(() => OrganizationCompactResponse)
  organization: OrganizationCompactResponse;

  @Expose()
  @ApiProperty({ type: () => DocumentGroupDocumentsItemResponse })
  @Type(() => DocumentGroupDocumentsItemResponse)
  documents: DocumentGroupDocumentsItemResponse[];

  @Expose()
  @ApiProperty()
  createdAt: string;
}

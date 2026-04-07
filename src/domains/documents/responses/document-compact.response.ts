import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { FileResponse } from '../../../files/responses/file.response';
import { swaggerDateStringExample } from '../../../shared/constants/swagger-examples.constants';
import { DocumentTypeCompactResponse } from '../../documents-types/responses/document-type.response';

export class CompactDocumentResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  number: string | null;

  @Expose()
  @ApiProperty({ example: swaggerDateStringExample })
  date: string;

  @Expose()
  @ApiProperty({ type: DocumentTypeCompactResponse })
  @Type(() => DocumentTypeCompactResponse)
  documentType: DocumentTypeCompactResponse;

  @Expose()
  @ApiProperty({ type: () => FileResponse })
  @Type(() => FileResponse)
  printFormFile: FileResponse;
}

import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { PersonalDocumentTypeResponse } from '../../../personal-documents-types/responses/personal-documents-type.response';

export class HiringDocumentsListResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  spaceId: string | null;

  @Expose()
  @ApiProperty()
  name: string | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  description: string | null;

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  createdAt: Date | null;

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  updatedAt: Date | null;

  @Expose()
  @ApiProperty({ type: () => PersonalDocumentTypeResponse, isArray: true })
  @Type(() => PersonalDocumentTypeResponse)
  personalDocumentTypes: PersonalDocumentTypeResponse[];
}

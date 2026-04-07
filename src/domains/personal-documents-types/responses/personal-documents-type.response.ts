import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

import { PersonalDocumentType } from '../entities/personal-documents-type.entity';

export class PersonalDocumentTypeResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({ enum: PersonalDocumentType, enumName: 'EPersonalDocumentType' })
  code: PersonalDocumentType;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  customName: string | null;
}

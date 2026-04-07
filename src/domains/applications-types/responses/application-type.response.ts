import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { FileResponse } from '../../../files/responses/file.response';
import { swaggerDateTimeStringExample } from '../../../shared/constants/swagger-examples.constants';
import { MintrudDocumentTypeResponse } from '../../mintrud-documents-types/responses/mintrud-document-type.response';
import { TemplateFieldResponse } from '../../template-fields/responses/template-field.response';
import {
  ApplicationAttachmentsMode,
  ApplicationTypeCategory,
} from '../entities/application-type.entity';

export class ApplicationTypeOrganizationsTemplatesItemResponse {
  @Expose()
  @ApiProperty()
  organizationId: string;

  @Expose()
  @ApiProperty()
  templateFileId: string;
}

export class ApplicationTypeResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  name: string;

  @Expose()
  @ApiProperty()
  active: boolean;

  @Expose()
  @ApiProperty()
  signingByEmployeeSesEnabled: boolean;

  @Expose()
  @ApiProperty()
  substitutorCreationHintEnabled: boolean;

  @Expose()
  @ApiProperty()
  allowRetroactively: boolean;

  @Expose()
  @ApiProperty({ enum: ApplicationTypeCategory, enumName: 'EApplicationTypeCategory' })
  category: ApplicationTypeCategory;

  @Expose()
  @ApiProperty({ enum: ApplicationAttachmentsMode, enumName: 'EApplicationAttachmentsMode' })
  attachmentsMode: ApplicationAttachmentsMode;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  attachmentsHint: string | null;

  @Expose()
  @ApiProperty({ type: MintrudDocumentTypeResponse })
  @Type(() => MintrudDocumentTypeResponse)
  mintrudDocumentType: MintrudDocumentTypeResponse;

  @Expose()
  @ApiProperty()
  routeTemplateId: string;

  @Expose()
  @ApiProperty({ type: FileResponse, nullable: true })
  @Type(() => FileResponse)
  defaultTemplateFile: FileResponse | null;

  @Expose()
  @ApiProperty({ type: ApplicationTypeOrganizationsTemplatesItemResponse, isArray: true })
  @Type(() => ApplicationTypeOrganizationsTemplatesItemResponse)
  organizationsTemplates: ApplicationTypeOrganizationsTemplatesItemResponse[];

  @Expose()
  @ApiProperty({ type: TemplateFieldResponse, isArray: true })
  @Type(() => TemplateFieldResponse)
  templateFields: TemplateFieldResponse[];

  @Expose()
  @ApiProperty({ example: swaggerDateTimeStringExample })
  createdAt: Date;

  @Expose()
  @ApiProperty({ example: swaggerDateTimeStringExample })
  updatedAt: Date;
}

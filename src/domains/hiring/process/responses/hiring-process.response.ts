import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { FileResponse } from '../../../../files/responses/file.response';
import { swaggerDateTimeStringExample } from '../../../../shared/constants/swagger-examples.constants';
import { DocumentTypeCompactResponse } from '../../..//documents-types/responses/document-type.response';
import { DepartmentCompactResponse } from '../../../departments/responses/department.response';
import { DocumentStatus } from '../../../documents/entities/document.entity';
import { SignatureResponse } from '../../../documents/responses/document.response';
import { CompactDocumentResponse } from '../../../documents/responses/document-compact.response';
import { OrganizationCompactResponse } from '../../../organizations/responses/organization.response';
import { PersonCompactResponse } from '../../../people/responses/person.response';
import { PersonalDocumentTypeResponse } from '../../../personal-documents-types/responses/personal-documents-type.response';
import { PositionResponse } from '../../../positions/responses/position.response';
import { HiringProcessStatus, NotifyChannel } from '../entities/hiring-process.entity';

import { CandidateResponse } from './candidate.response';

export class HiringDocumentGroupDocumentsItemResponse {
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
  @ApiProperty()
  requiresCandidateAction: boolean;

  @Expose()
  @ApiProperty({ type: () => DocumentTypeCompactResponse })
  @Type(() => DocumentTypeCompactResponse)
  documentType: DocumentTypeCompactResponse;
}

export class HiringProcessDocumentsGroupResponse {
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
  @ApiProperty({ type: () => HiringDocumentGroupDocumentsItemResponse, isArray: true })
  @Type(() => HiringDocumentGroupDocumentsItemResponse)
  documents: HiringDocumentGroupDocumentsItemResponse[];

  @Expose()
  @ApiProperty()
  createdAt: string;
}

export class HiringProcessPersonalDocumentResponse {
  @Expose()
  @ApiProperty({ type: () => PersonalDocumentTypeResponse })
  @Type(() => PersonalDocumentTypeResponse)
  documentType: PersonalDocumentTypeResponse;

  @Expose()
  @ApiPropertyOptional({ type: String, nullable: true })
  fileId: string | null;

  @Expose()
  @ApiProperty({ type: () => FileResponse })
  @Type(() => FileResponse)
  file: FileResponse;
}

export class HiringProcessRegulationResponse {
  @Expose()
  @ApiProperty({ type: () => CompactDocumentResponse })
  @Type(() => CompactDocumentResponse)
  document: CompactDocumentResponse;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  sesSignatureId: string | null;

  @Expose()
  @ApiProperty({ type: () => SignatureResponse })
  @Type(() => SignatureResponse)
  sesSignature: SignatureResponse;
}

export class HiringProcessResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  spaceId: string;

  @Expose()
  @ApiProperty({ enum: HiringProcessStatus, enumName: 'EHiringProcessStatus' })
  status: String;

  @Expose()
  @ApiProperty({ type: Date })
  startDate: Date;

  @Expose()
  @ApiProperty({ type: () => OrganizationCompactResponse })
  @Type(() => OrganizationCompactResponse)
  organization: OrganizationCompactResponse;

  @Expose()
  @ApiProperty({ type: () => DepartmentCompactResponse })
  @Type(() => DepartmentCompactResponse)
  department: DepartmentCompactResponse;

  @Expose()
  @ApiProperty({ type: () => PositionResponse })
  @Type(() => PositionResponse)
  position: PositionResponse;

  @Expose()
  @ApiProperty({ type: () => CandidateResponse })
  @Type(() => CandidateResponse)
  candidate: CandidateResponse;

  @Expose()
  @ApiProperty({
    type: () => PersonCompactResponse,
    description: 'Данные ответственного за процесс',
  })
  @Type(() => PersonCompactResponse)
  responsiblePerson: PersonCompactResponse;

  @Expose()
  @ApiProperty({ enum: NotifyChannel, enumName: 'ENotifyChannel' })
  notifyChannel: NotifyChannel;

  @Expose()
  @ApiProperty({ type: Date })
  createdAt: Date;

  @Expose()
  @ApiProperty({ type: Date })
  updatedAt: Date;

  @Expose()
  @ApiProperty({ type: () => HiringProcessPersonalDocumentResponse, isArray: true })
  @Type(() => HiringProcessPersonalDocumentResponse)
  requiredDocuments: HiringProcessPersonalDocumentResponse[];

  @Expose()
  @ApiProperty({ type: () => HiringProcessDocumentsGroupResponse, nullable: true })
  @Type(() => HiringProcessDocumentsGroupResponse)
  hiringDocumentsGroup: HiringProcessDocumentsGroupResponse | null;

  @Expose()
  @ApiProperty({
    type: Date,
    nullable: true,
    example: swaggerDateTimeStringExample,
    description: 'Время отправки сотруднику запроса на загрузку сканов запрашиваемых документов',
  })
  requiredDocumentsRequestedAt: Date | null;

  @Expose()
  @ApiProperty({
    type: Date,
    nullable: true,
    example: swaggerDateTimeStringExample,
    description: 'Время пропуска этапа подгрузки сканов по запрашиваемым документам',
  })
  requiredDocumentsSkippedAt: Date | null;

  @Expose()
  @ApiProperty({
    type: Date,
    nullable: true,
    example: swaggerDateTimeStringExample,
    description: 'Время принятия сканов запрашиваемых документов',
  })
  requiredDocumentsAcceptedAt: Date | null;

  @Expose()
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Комментарий при отклонении документов',
  })
  requiredDocumentsRejectComment: string | null;

  @Expose()
  @ApiProperty({
    description: 'Список идентификаторов запрашиваемых документов, требующих корректировки',
    type: String,
    isArray: true,
  })
  rejectedDocumentsIds: string[];

  @Expose()
  @ApiProperty({ type: () => HiringProcessRegulationResponse, isArray: true })
  @Type(() => HiringProcessRegulationResponse)
  regulations: HiringProcessRegulationResponse[];

  @Expose()
  @ApiProperty({
    type: Date,
    nullable: true,
    example: swaggerDateTimeStringExample,
    description: 'Время отправки сотруднику запроса на загрузку ЛНА',
  })
  regulationsRequestedAt: Date | null;

  @Expose()
  @ApiProperty({
    type: Date,
    nullable: true,
    example: swaggerDateTimeStringExample,
    description: 'Время пропуска этапа подгрузки ЛНА',
  })
  regulationsSkippedAt: Date | null;

  @Expose()
  @ApiProperty({
    type: Date,
    nullable: true,
    example: swaggerDateTimeStringExample,
    description: 'Время подписания сотрудником всех ЛНА',
  })
  regulationsSignedAt: Date | null;

  @Expose()
  @ApiProperty({
    type: Date,
    nullable: true,
    example: swaggerDateTimeStringExample,
    description: 'Время подписания сотрудником соглашения об использовании ПЭП',
  })
  agreementSignedAt: Date | null;

  @Expose()
  @ApiProperty({ type: () => FileResponse, isArray: true })
  @Type(() => FileResponse)
  attachments: FileResponse[];

  @Expose()
  @ApiProperty({
    type: Date,
    nullable: true,
    example: swaggerDateTimeStringExample,
    description: 'Время отмены процесса',
  })
  cancelledAt: Date | null;
}

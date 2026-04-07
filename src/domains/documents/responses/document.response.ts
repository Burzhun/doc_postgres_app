import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { FileResponse } from '../../../files/responses/file.response';
import {
  swaggerDateStringExample,
  swaggerDateTimeStringExample,
} from '../../../shared/constants/swagger-examples.constants';
import { CommentResponse } from '../../comments/responses/comment.response';
import { DocumentTypeResponse } from '../../documents-types/responses/document-type.response';
import { PersonResponse } from '../../people/responses/person.response';
import { RelatedEntityResponse } from '../../relations/responses/relations.response';
import { RouteResponse } from '../../routes/responses/route.response';
import { UserResponse } from '../../users/responses/current-user.response';
import { DocumentStatus } from '../entities/document.entity';

import { CompactDocumentResponse } from './document-compact.response';

export class DocumentsResponseOrganization {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  name: string;

  @Expose()
  @ApiProperty()
  shortName: string;

  @Expose()
  @ApiProperty()
  inn: string;

  @Expose()
  @ApiProperty()
  kpp: string;

  @Expose()
  @ApiProperty()
  ogrn: string;
}

export class SignatureResponse {
  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  signedAt: Date | null;
}

class ReviewResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({ type: () => SignatureResponse })
  @Type(() => SignatureResponse)
  sesSignature: SignatureResponse;

  @Expose()
  @ApiProperty({ type: () => UserResponse })
  @Type(() => UserResponse)
  user: UserResponse;
}

export class DocumentResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  number: string | null;

  @Expose()
  @ApiProperty({ enum: DocumentStatus, enumName: 'EDocumentStatus' })
  status: DocumentStatus;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  notice: string | null;

  @Expose()
  @ApiProperty({ example: swaggerDateStringExample })
  date: string;

  @Expose()
  @ApiProperty({ type: () => PersonResponse })
  @Type(() => PersonResponse)
  creator: PersonResponse;

  @Expose()
  @ApiProperty({ type: () => PersonResponse, nullable: true })
  @Type(() => PersonResponse)
  responsible: PersonResponse | null;

  @Expose()
  @ApiProperty({ type: DocumentsResponseOrganization })
  @Type(() => DocumentsResponseOrganization)
  organization: DocumentsResponseOrganization;

  @Expose()
  @ApiProperty({ type: DocumentTypeResponse })
  @Type(() => DocumentTypeResponse)
  documentType: DocumentTypeResponse;

  @Expose()
  @ApiProperty({ type: () => FileResponse })
  @Type(() => FileResponse)
  originalFile: FileResponse;

  @Expose()
  @ApiProperty({ type: () => FileResponse })
  @Type(() => FileResponse)
  printFormFile: FileResponse;

  @Expose()
  @ApiProperty({ type: () => RouteResponse })
  @Type(() => RouteResponse)
  route: RouteResponse;

  @Expose()
  @ApiProperty({ type: () => CommentResponse, isArray: true })
  @Type(() => CommentResponse)
  comments: CommentResponse[];

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  flowStartedAt: Date | null;

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  rejectedAt: Date | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  rejectReason: string | null;

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  flowCompletedAt: Date | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  annulingReason?: string | null;

  @Expose()
  @ApiProperty({ type: Date, example: swaggerDateTimeStringExample })
  createdAt: Date;

  @Expose()
  @ApiProperty({ type: Date, example: swaggerDateTimeStringExample })
  updatedAt: Date;

  @Expose()
  @ApiProperty({ type: Date, example: swaggerDateTimeStringExample, nullable: true })
  deletedAt: Date | null;

  @Expose()
  @ApiProperty({ type: CompactDocumentResponse, nullable: true })
  @Type(() => CompactDocumentResponse)
  annulingDocument: CompactDocumentResponse | null;

  @Expose()
  @ApiProperty({ type: CompactDocumentResponse, nullable: true })
  @Type(() => CompactDocumentResponse)
  annuledDocument: CompactDocumentResponse | null;

  @ApiProperty({ type: String, nullable: true })
  @Expose()
  hiringProcessId: string | null;

  @Expose()
  @ApiProperty({ type: RelatedEntityResponse, isArray: true })
  @Type(() => RelatedEntityResponse)
  related: RelatedEntityResponse[];

  @Expose()
  @ApiProperty({ type: () => ReviewResponse, isArray: true })
  @Type(() => ReviewResponse)
  reviews: ReviewResponse[];
}

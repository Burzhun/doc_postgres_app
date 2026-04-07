import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import {
  swaggerDateStringExample,
  swaggerDateTimeStringExample,
} from '../../../shared/constants/swagger-examples.constants';
import { OrganizationCompactResponse } from '../../organizations/responses/organization.response';
import { RouteResponse } from '../../routes/responses/route.response';
import { DocumentStatus } from '../entities/document.entity';

class DocumentsRegistryResponseItemCreatorPosition {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  name: string;
}

class DocumentsRegistryResponseItemCreatorEmployee {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({ type: DocumentsRegistryResponseItemCreatorPosition })
  @Type(() => DocumentsRegistryResponseItemCreatorPosition)
  position: DocumentsRegistryResponseItemCreatorPosition;
}

class DocumentsRegistryResponseItemCreator {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  firstName: string;

  @Expose()
  @ApiProperty()
  lastName: string;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  patronymic: string | null;

  @Expose()
  @ApiProperty({ type: DocumentsRegistryResponseItemCreatorEmployee, isArray: true })
  @Type(() => DocumentsRegistryResponseItemCreatorEmployee)
  employees: DocumentsRegistryResponseItemCreatorEmployee[];
}

class DocumentsRegistryResponseItemType {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  name: string;

  @Expose()
  @ApiProperty()
  signingByEmployeeSesEnabled: boolean;

  @Expose()
  @ApiProperty()
  substitutorCreationHintEnabled: boolean;
}

export class DocumentsRegistryResponseItem {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  number: string | null;

  @Expose()
  @ApiProperty()
  commentsCount: number;

  @Expose()
  @ApiProperty({ enum: DocumentStatus, enumName: 'EDocumentStatus' })
  status: DocumentStatus;

  @Expose()
  @ApiProperty({ example: swaggerDateStringExample })
  date: string;

  @Expose()
  @ApiProperty({ type: DocumentsRegistryResponseItemCreator })
  @Type(() => DocumentsRegistryResponseItemCreator)
  creator: DocumentsRegistryResponseItemCreator;

  @Expose()
  @ApiProperty({ type: DocumentsRegistryResponseItemType })
  @Type(() => DocumentsRegistryResponseItemType)
  documentType: DocumentsRegistryResponseItemType;

  @Expose()
  @ApiProperty({ type: () => OrganizationCompactResponse })
  @Type(() => OrganizationCompactResponse)
  organization: OrganizationCompactResponse;

  @Expose()
  @ApiProperty({ type: () => RouteResponse })
  @Type(() => RouteResponse)
  route: RouteResponse;

  @Expose()
  @ApiProperty({ type: Date, example: swaggerDateTimeStringExample, nullable: true })
  flowStartedAt: Date | null;

  @Expose()
  @ApiProperty({ type: Date, example: swaggerDateTimeStringExample, nullable: true })
  flowCompletedAt: Date | null;

  @Expose()
  @ApiProperty({ type: Date, example: swaggerDateTimeStringExample, nullable: true })
  rejectedAt: Date | null;

  @Expose()
  @ApiProperty({ type: Date, example: swaggerDateTimeStringExample })
  createdAt: Date;

  @Expose()
  @ApiProperty({ type: Date, example: swaggerDateTimeStringExample, nullable: true })
  deletedAt: Date | null;
}

export class DocumentsRegistryResponse {
  @Expose()
  @ApiProperty({ type: DocumentsRegistryResponseItem, isArray: true })
  @Type(() => DocumentsRegistryResponseItem)
  data: DocumentsRegistryResponseItem[];

  @ApiProperty()
  @Expose()
  total: number;
}

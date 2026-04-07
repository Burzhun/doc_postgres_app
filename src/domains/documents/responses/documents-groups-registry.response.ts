import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import {
  swaggerDateStringExample,
  swaggerDateTimeStringExample,
} from '../../../shared/constants/swagger-examples.constants';
import { OrganizationCompactResponse } from '../../organizations/responses/organization.response';

export class DocumentsGroupsRegistryResponseItem {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({ example: swaggerDateStringExample })
  date: string;

  @Expose()
  @ApiProperty()
  name: string;

  @Expose()
  @ApiProperty({ type: () => OrganizationCompactResponse })
  @Type(() => OrganizationCompactResponse)
  organization: OrganizationCompactResponse;

  @Expose()
  @ApiProperty({ type: Date, example: swaggerDateTimeStringExample })
  createdAt: Date;
}

export class DocumentsGroupsRegistryResponse {
  @Expose()
  @ApiProperty({ type: DocumentsGroupsRegistryResponseItem, isArray: true })
  @Type(() => DocumentsGroupsRegistryResponseItem)
  data: DocumentsGroupsRegistryResponseItem[];

  @ApiProperty()
  @Expose()
  total: number;
}

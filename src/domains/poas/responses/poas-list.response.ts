import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { PersonEntity } from '../../people/entities/person.entity';
import { PersonCompactResponse } from '../../people/responses/person.response';

export enum PublishedPoaListItemStatus {
  WaitingForConfirmation = 'WaitingForConfirmation',
  Rejected = 'Rejected',
  Created = 'Created',
  Active = 'Active',
  Expired = 'Expired',
  Revoked = 'Revoked',
}

class PoasListResponseItemPrincipal {
  @ApiProperty({ type: String, nullable: true })
  @Expose()
  inn: string | null;

  @ApiProperty({ type: String, nullable: true })
  @Expose()
  displayName: string | null;

  @ApiProperty({ type: String, nullable: true })
  @Expose()
  ogrn?: string | null;

  @ApiProperty({ type: String, nullable: true })
  @Expose()
  kpp?: string | null;

  @ApiProperty({ type: String, nullable: true })
  @Expose()
  snils?: string | null;
}

class PoasListResponseItemRepresentative {
  @ApiProperty({ type: String, nullable: true })
  @Expose()
  inn: string | null;

  @ApiProperty({ type: String, nullable: true })
  @Expose()
  displayName: string | null;

  @ApiProperty({ type: String, nullable: true })
  @Expose()
  snils?: string | null;
}

class PoasListResponseItem {
  @ApiProperty({ type: Date })
  @Expose()
  lastUpdateDate: Date;

  @ApiProperty({ type: String })
  @Expose()
  poaRegistryType: string;

  @ApiProperty({ type: String })
  @Expose()
  poaNumber: string;

  @ApiProperty()
  @Expose()
  number: string;

  @ApiProperty({ type: String })
  @Expose()
  type: string;

  @ApiProperty({ type: Date })
  @Expose()
  startDate: Date;

  @ApiProperty({ type: Date })
  @Expose()
  endDate: Date;

  @ApiPropertyOptional({
    enum: PublishedPoaListItemStatus,
    enumName: 'EPublishedPoaListItemStatus',
  })
  @Expose()
  status?: PublishedPoaListItemStatus;

  @Expose()
  @ApiProperty({ type: PoasListResponseItemPrincipal, isArray: true })
  @Type(() => PoasListResponseItemPrincipal)
  principals: PoasListResponseItemPrincipal[];

  @Expose()
  @ApiProperty({ type: PoasListResponseItemRepresentative, isArray: true })
  @Type(() => PoasListResponseItemRepresentative)
  representatives: PoasListResponseItemRepresentative[];

  // не отдается в ответе, участвует во внутренней логике
  representativePerson?: PersonEntity;
}

class PoaListMeta {
  @ApiProperty()
  @Expose()
  totalCount: number;
}

export class PoasListResponse {
  @ApiProperty({ type: PoasListResponseItem, isArray: true })
  @Expose()
  @Type(() => PoasListResponseItem)
  data: PoasListResponseItem[];

  @ApiProperty({ type: PoaListMeta })
  @Type(() => PoaListMeta)
  @Expose()
  meta: PoaListMeta;
}

export class PoasCompactListItemResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  number: string;

  @Expose()
  @ApiProperty({ type: 'string', format: 'datetime' })
  startDate: string;

  @Expose()
  @ApiProperty({ type: 'string', format: 'datetime' })
  endDate: string;

  @Expose()
  @ApiProperty({ enum: PublishedPoaListItemStatus, enumName: 'EPublishedPoaListItemStatus' })
  status: PublishedPoaListItemStatus;

  @Expose()
  @ApiProperty({ type: () => PersonCompactResponse })
  @Type(() => PersonCompactResponse)
  representativePerson: PersonCompactResponse;
}

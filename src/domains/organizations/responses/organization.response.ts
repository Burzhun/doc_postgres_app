import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { PersonCompactResponse } from '../../people/responses/person.response';
import { PoaCompactResponse } from '../../poas/responses/poa.response';
import { AffiliationType } from '../entities/organization.entity';

export class OrganizationTopManagerResponse {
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
  @ApiProperty({ nullable: true, type: String })
  patronymic: string | null;

  @Expose()
  @ApiProperty()
  snils: string;

  @Expose()
  @ApiProperty()
  inn: string;
}

export class OrganizationSignerResponse {
  @Expose()
  @ApiProperty({ type: () => PersonCompactResponse })
  @Type(() => PersonCompactResponse)
  person: PersonCompactResponse;

  @Expose()
  @ApiProperty({ type: () => PoaCompactResponse })
  @Type(() => PoaCompactResponse)
  poa: PoaCompactResponse;
}

export class SignerPoaListItemResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  number: string;

  @Expose()
  @ApiProperty({ type: 'string', format: 'datetime' })
  dateStart: string;

  @Expose()
  @ApiProperty({ type: 'string', format: 'datetime' })
  dateEnd: string;
}

export class SignersListItemResponse {
  @Expose()
  @ApiProperty({ type: () => PersonCompactResponse })
  @Type(() => PersonCompactResponse)
  person: PersonCompactResponse;

  @Expose()
  @ApiProperty({
    description:
      'Данные доверенности, на основании которой подписант имеет право подписи. Если null, подписант – лицо, действующее без доверенности',
    type: () => SignerPoaListItemResponse,
    nullable: true,
  })
  @Type(() => SignerPoaListItemResponse)
  poa: SignerPoaListItemResponse | null;

  @Expose()
  @ApiProperty()
  userId: string;
}

export class OrganizationResponse {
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

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  address: string | null;

  @Expose()
  @ApiProperty({ type: String, example: '01', nullable: true })
  regionCode: string | null;

  @Expose()
  @ApiProperty({ type: OrganizationTopManagerResponse, nullable: true })
  @Type(() => OrganizationTopManagerResponse)
  topManager: OrganizationTopManagerResponse | null;

  @Expose()
  @ApiProperty({ enum: AffiliationType, enumName: 'EAffiliationType' })
  affiliationType: AffiliationType;

  @Expose()
  @ApiProperty({ type: () => OrganizationSignerResponse, isArray: true })
  @Type(() => OrganizationSignerResponse)
  signers: OrganizationSignerResponse[];

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  parentId: string | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  integrationId: string | null;
}

export class OrganizationCompactResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  shortName: string;
}

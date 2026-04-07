import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { DepartmentResponse } from '../../departments/responses/department.response';
import { AffiliationType } from '../entities/organization.entity';

import { OrganizationSignerResponse } from './organization.response';

class OrganizationListResponseTopManager {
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

class OrganizationsListResponseItem {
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
  @ApiProperty({ type: OrganizationListResponseTopManager, nullable: true })
  @Type(() => OrganizationListResponseTopManager)
  topManager: OrganizationListResponseTopManager | null;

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

  @Expose()
  @ApiProperty({ type: () => DepartmentResponse, isArray: true })
  @Type(() => DepartmentResponse)
  departments?: DepartmentResponse[];
}

export class OrganizationsListResponse {
  @Expose()
  @ApiProperty({ type: () => OrganizationsListResponseItem, isArray: true })
  @Type(() => OrganizationsListResponseItem)
  data: OrganizationsListResponseItem[];

  @Expose()
  @ApiProperty()
  total: number;
}

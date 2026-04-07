import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

export class DepartmentsListResponseItemOrganization {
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
  @ApiProperty({ type: String, nullable: true })
  integrationId: string | null;
}

class DepartmentsListResponseItemManager {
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
}

export class DepartmentsListResponseItem {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  name: string;

  @Expose()
  @ApiProperty()
  closed: boolean;

  @Expose()
  @ApiProperty({ type: () => DepartmentsListResponseItemOrganization })
  @Type(() => DepartmentsListResponseItemOrganization)
  organization: DepartmentsListResponseItemOrganization;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  @Type(() => String)
  parentId: string | null;

  @Expose()
  @ApiProperty({ type: DepartmentsListResponseItemManager, nullable: true })
  @Type(() => DepartmentsListResponseItemManager)
  manager: DepartmentsListResponseItemManager | null;

  @Expose()
  @ApiProperty()
  isBranch: boolean;
}

export class DepartmentsListResponse {
  @Expose()
  @ApiProperty({ type: () => DepartmentsListResponseItem, isArray: true })
  @Type(() => DepartmentsListResponseItem)
  data: DepartmentsListResponseItem[];

  @Expose()
  @ApiProperty()
  total: number;
}

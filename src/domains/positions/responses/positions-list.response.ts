import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

export class PositionsListResponseItemOrganization {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  name: string;

  @Expose()
  @ApiProperty()
  shortName: string;
}

export class PositionsListResponseItemDepartment {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  name: string;

  @Expose()
  @ApiProperty({ type: PositionsListResponseItemOrganization })
  @Type(() => PositionsListResponseItemOrganization)
  organization: PositionsListResponseItemOrganization;
}

export class PositionsListResponseItem {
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
  @ApiProperty({ type: PositionsListResponseItemDepartment })
  @Type(() => PositionsListResponseItemDepartment)
  department: PositionsListResponseItemDepartment;
}

export class PositionsListResponse {
  @Expose()
  @ApiProperty({ type: PositionsListResponseItem, isArray: true })
  @Type(() => PositionsListResponseItem)
  data: PositionsListResponseItem[];

  @Expose()
  @ApiProperty()
  total: number;
}

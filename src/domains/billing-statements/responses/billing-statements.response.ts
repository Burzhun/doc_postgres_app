import { ApiProperty } from '@nestjs/swagger';
import { Expose, Transform, Type } from 'class-transformer';
import dayjs from 'dayjs';

export class BillingResponseItem {
  @Expose()
  @ApiProperty()
  fileId: string;

  @Expose()
  @ApiProperty()
  year: number;

  @Expose()
  @ApiProperty()
  month: number;

  @Expose()
  @ApiProperty()
  createdAt: string;
}

export class BillingEmployeeResponseItem {
  @Expose()
  @ApiProperty()
  @Transform(({ obj }) => obj.id)
  employeeId: string;

  @Expose()
  @ApiProperty()
  @Transform(({ obj }) => (obj.dismissedDate ? dayjs(obj.dismissedDate).isBefore(dayjs()) : false))
  isEmployeeDismissed: boolean;

  @Expose()
  @ApiProperty()
  @Transform(({ obj }) => obj.organization.shortName)
  organizationName: string;

  @Expose()
  @ApiProperty()
  @Transform(({ obj }) => obj.position.name)
  positionName: string;

  @Expose()
  @ApiProperty({ type: () => BillingResponseItem, isArray: true })
  @Type(() => BillingResponseItem)
  billings: BillingResponseItem[];
}

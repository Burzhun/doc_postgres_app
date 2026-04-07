import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

export class ProductionCalendarDayResponse {
  @Expose()
  @ApiProperty()
  date: string;

  @Expose()
  @ApiProperty()
  type_text: string;

  @Expose()
  @ApiProperty()
  type_id: number;

  @Expose()
  @ApiProperty()
  week_day: string;

  @Expose()
  @ApiProperty()
  working_hours: number;

  @Expose()
  @ApiProperty()
  note: string;
}

export class ProductionCalendarResponse {
  @Expose()
  @ApiProperty()
  status: string;

  @ApiProperty({ type: ProductionCalendarDayResponse, isArray: true })
  @Expose()
  @Type(() => ProductionCalendarDayResponse)
  days: ProductionCalendarDayResponse[];
}

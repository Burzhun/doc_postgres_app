import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { AbsenceType } from '../absences.constants';

import { AbsencesEmployee } from './absence.response';

export class AbsencesListResponseItem {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({ enum: AbsenceType, enumName: 'AbsenceType' })
  type: AbsenceType;

  @Expose()
  @ApiProperty()
  dateFrom: string;

  @Expose()
  @ApiProperty()
  dateTo: string;

  @Expose()
  @ApiProperty({ nullable: true, type: String })
  comment: string | null;

  @Expose()
  @ApiProperty({ type: () => AbsencesEmployee })
  @Type(() => AbsencesEmployee)
  employee: AbsencesEmployee;

  @Expose()
  @ApiProperty({ type: () => AbsencesEmployee })
  @Type(() => AbsencesEmployee)
  createdByEmployee: AbsencesEmployee;

  @Expose()
  @ApiProperty()
  createdAt: Date;

  @Expose()
  @ApiProperty()
  updatedAt: Date;
}

export class AbsencesListResponse {
  @Expose()
  @ApiProperty({ type: () => AbsencesListResponseItem, isArray: true })
  @Type(() => AbsencesListResponseItem)
  data: AbsencesListResponseItem[];

  @Expose()
  @ApiProperty()
  total: number;
}

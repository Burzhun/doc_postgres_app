import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { DepartmentCompactResponse } from '../../departments/responses/department.response';
import { PersonCompactResponse } from '../../people/responses/person.response';
import { AbsenceType } from '../absences.constants';

export class AbsencesEmployee {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({ type: () => PersonCompactResponse })
  @Type(() => PersonCompactResponse)
  person: PersonCompactResponse;

  @Expose()
  @ApiProperty({ type: () => DepartmentCompactResponse })
  @Type(() => DepartmentCompactResponse)
  department: DepartmentCompactResponse;
}

export class AbsenceResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  spaceId: string;

  @Expose()
  @ApiProperty({ type: () => AbsencesEmployee })
  @Type(() => AbsencesEmployee)
  employee: AbsencesEmployee;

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
  createdByEmployee: AbsencesEmployee;

  @Expose()
  @ApiProperty()
  createdAt: Date;

  @Expose()
  @ApiProperty()
  updatedAt: Date;

  @Expose()
  @ApiProperty({ nullable: true, type: Date })
  deletedAt: Date | null;
}

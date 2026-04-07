import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { DepartmentCompactResponse } from '../../../departments/responses/department.response';
import { OrganizationCompactResponse } from '../../../organizations/responses/organization.response';
import { PersonCompactResponse } from '../../../people/responses/person.response';
import { PositionResponse } from '../../../positions/responses/position.response';

import { CandidateCompactResponse } from './candidate.response';

export class HiringProcessListItemResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({ type: () => OrganizationCompactResponse })
  @Type(() => OrganizationCompactResponse)
  organization: OrganizationCompactResponse;

  @Expose()
  @ApiProperty({ type: () => CandidateCompactResponse })
  @Type(() => CandidateCompactResponse)
  candidate: CandidateCompactResponse;

  @Expose()
  @ApiProperty({ type: () => PersonCompactResponse })
  @Type(() => PersonCompactResponse)
  responsiblePerson: PersonCompactResponse;

  @Expose()
  @ApiProperty({ type: () => DepartmentCompactResponse })
  @Type(() => DepartmentCompactResponse)
  department: DepartmentCompactResponse;

  @Expose()
  @ApiProperty({ type: () => PositionResponse })
  @Type(() => PositionResponse)
  position: PositionResponse;

  @Expose()
  @ApiProperty()
  startDate: string;

  @Expose()
  @ApiProperty()
  status: string;
}

export class HiringProcessListResponse {
  @Expose()
  @ApiProperty({ type: () => HiringProcessListItemResponse, isArray: true })
  @Type(() => HiringProcessListItemResponse)
  data: HiringProcessListItemResponse[];

  @Expose()
  @ApiProperty({ type: Number })
  total: number;
}

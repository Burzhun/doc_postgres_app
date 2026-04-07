import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { swaggerDateTimeStringExample } from '../../../shared/constants/swagger-examples.constants';
import { OrganizationCompactResponse } from '../../organizations/responses/organization.response';
import { PersonCompactResponse } from '../../people/responses/person.response';
import { EStatementStatus } from '../entities/statement.entity';

export class StatementTypeItemResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  name: string;
}

export class StatementListItemResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  number: string;

  @Expose()
  @ApiProperty({ type: StatementTypeItemResponse, nullable: false })
  @Type(() => StatementTypeItemResponse)
  type: StatementTypeItemResponse;

  @Expose()
  @ApiProperty({ enum: EStatementStatus, enumName: 'EStatementStatus' })
  status: EStatementStatus;

  @Expose()
  @ApiProperty({ type: OrganizationCompactResponse })
  @Type(() => OrganizationCompactResponse)
  organization: OrganizationCompactResponse;

  @Expose()
  @ApiProperty({ example: swaggerDateTimeStringExample })
  createdAt: string;
}

class EmployeeResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  department: string;

  @Expose()
  @ApiProperty()
  position: string;
}

export class StatementHRListItemResponse extends StatementListItemResponse {
  @Expose()
  @ApiProperty({ type: PersonCompactResponse })
  @Type(() => PersonCompactResponse)
  person: PersonCompactResponse;

  @Expose()
  @ApiProperty({ type: EmployeeResponse })
  @Type(() => EmployeeResponse)
  employee: EmployeeResponse;
}

export class StatementsRegistryResponse {
  @Expose()
  @ApiProperty({ type: StatementListItemResponse, isArray: true })
  @Type(() => StatementListItemResponse)
  data: StatementListItemResponse[];

  @ApiProperty()
  @Expose()
  total: number;
}

export class StatementsRegistryHrResponse {
  @Expose()
  @ApiProperty({ type: StatementHRListItemResponse, isArray: true })
  @Type(() => StatementHRListItemResponse)
  data: StatementHRListItemResponse[];

  @ApiProperty()
  @Expose()
  total: number;
}

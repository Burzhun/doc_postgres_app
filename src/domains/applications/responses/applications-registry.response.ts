import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { swaggerDateTimeStringExample } from '../../../shared/constants/swagger-examples.constants';
import { ApplicationTypeListItemResponse } from '../../applications-types/responses/application-type-list-item.response';
import { DepartmentCompactResponse } from '../../departments/responses/department.response';
import { OrganizationCompactResponse } from '../../organizations/responses/organization.response';
import { RouteResponse } from '../../routes/responses/route.response';

class ApplicationListItemPersonEmployeePositionResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  name: string;
}

class ApplicationListItemPersonEmployeeOrganizationResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  shortName: string;
}

class ApplicationListItemPersonEmployeeDepartmentResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  name: string;
}

class ApplicationListItemPersonEmployeeResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({ type: ApplicationListItemPersonEmployeePositionResponse })
  @Type(() => ApplicationListItemPersonEmployeePositionResponse)
  position: ApplicationListItemPersonEmployeePositionResponse;

  @Expose()
  @ApiProperty({ type: ApplicationListItemPersonEmployeeOrganizationResponse })
  @Type(() => ApplicationListItemPersonEmployeeOrganizationResponse)
  organization: ApplicationListItemPersonEmployeeOrganizationResponse;

  @Expose()
  @ApiProperty({ type: ApplicationListItemPersonEmployeeDepartmentResponse })
  @Type(() => ApplicationListItemPersonEmployeeDepartmentResponse)
  department: ApplicationListItemPersonEmployeeDepartmentResponse;
}

class ApplicationListItemPersonResponse {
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
  @ApiProperty({ type: String, nullable: true })
  patronymic: string | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  snils: string | null;

  @Expose()
  @ApiProperty({ nullable: true })
  issuer: string;

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  issueDate: Date | null;

  @Expose()
  @ApiProperty({ nullable: true })
  departmentCode: string;

  @Expose()
  @ApiProperty({ nullable: true })
  birthPlace: string;

  @Expose()
  @ApiProperty({ type: ApplicationListItemPersonEmployeeResponse, isArray: true })
  @Type(() => ApplicationListItemPersonEmployeeResponse)
  employees: ApplicationListItemPersonEmployeeResponse[];
}

class ApplicationsListItemEmployeeResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({ type: ApplicationListItemPersonResponse })
  @Type(() => ApplicationListItemPersonResponse)
  person: ApplicationListItemPersonResponse;

  @Expose()
  @ApiProperty({ type: OrganizationCompactResponse })
  @Type(() => OrganizationCompactResponse)
  organization: OrganizationCompactResponse;

  @Expose()
  @ApiProperty({ type: DepartmentCompactResponse })
  @Type(() => DepartmentCompactResponse)
  department: DepartmentCompactResponse;
}

class ApplicationsListItemResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  commentsCount: number;

  @Expose()
  @ApiProperty()
  date: string;

  @Expose()
  @ApiProperty()
  createdAt: Date;

  @Expose()
  @ApiProperty()
  updatedAt: Date;

  @Expose()
  @ApiProperty({ type: ApplicationsListItemEmployeeResponse })
  @Type(() => ApplicationsListItemEmployeeResponse)
  employee: ApplicationsListItemEmployeeResponse;

  @Expose()
  @ApiProperty({ type: ApplicationTypeListItemResponse })
  @Type(() => ApplicationTypeListItemResponse)
  applicationType: ApplicationTypeListItemResponse;

  @Expose()
  @ApiProperty({ type: () => RouteResponse })
  @Type(() => RouteResponse)
  route: RouteResponse;

  @Expose()
  @ApiProperty({ type: Date, example: swaggerDateTimeStringExample, nullable: true })
  flowCompletedAt: Date | null;

  @Expose()
  @ApiProperty({ type: Date, example: swaggerDateTimeStringExample, nullable: true })
  rejectedAt: Date | null;

  @Expose()
  @ApiProperty({ type: Date, example: swaggerDateTimeStringExample, nullable: true })
  deletedAt: Date | null;
}

export class ApplicationsRegistryResponse {
  @Expose()
  @ApiProperty({ type: ApplicationsListItemResponse, isArray: true })
  @Type(() => ApplicationsListItemResponse)
  data: ApplicationsListItemResponse[];

  @Expose()
  @ApiProperty()
  total: number;
}

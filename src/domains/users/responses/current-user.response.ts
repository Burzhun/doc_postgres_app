import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { IntegrationType } from '../../../integrations/sync-1c/entities/integration.entity';
import { NqesCertificateShortResponse } from '../../nqes/responses/nqes-certificate-short.response';
import { PersonResponse } from '../../people/responses/person.response';
import { UserPermissionFieldResponse } from '../permissions/permission.types';
import { UserRole } from '../users.constants';

class CurrentUserSpaceIntegrationResponse {
  @Expose()
  @ApiProperty({ enum: IntegrationType, enumName: 'EIntegrationType' })
  type: IntegrationType;

  @Expose()
  @ApiProperty({ type: 'string', nullable: true })
  apiKey: string | null;
}

class CurrentUserResponseSpace {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  name: string;

  @Expose()
  @ApiProperty({ type: CurrentUserSpaceIntegrationResponse, nullable: true })
  @Type(() => CurrentUserSpaceIntegrationResponse)
  integration: CurrentUserSpaceIntegrationResponse | null;
}

class CurrentUserEmployeePositionResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  name: string;
}

class CurrentUserEmployeeDepartmentResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  name: string;
}

class CurrentUserEmployeeOrganizationResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  shortName: string;
}

class CurrentUserEmployeeResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({ type: CurrentUserEmployeePositionResponse, nullable: true })
  @Type(() => CurrentUserEmployeePositionResponse)
  position: CurrentUserEmployeePositionResponse | null;

  @Expose()
  @ApiProperty({ type: CurrentUserEmployeeOrganizationResponse })
  @Type(() => CurrentUserEmployeeOrganizationResponse)
  organization: CurrentUserEmployeeOrganizationResponse;

  @Expose()
  @ApiProperty({ type: CurrentUserEmployeeDepartmentResponse, nullable: true })
  @Type(() => CurrentUserEmployeeDepartmentResponse)
  department: CurrentUserEmployeeDepartmentResponse | null;
}

export class UserIdResponse {
  @Expose()
  @ApiProperty()
  id: string;
}

export class UserResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  personId: string;

  @Expose()
  @ApiProperty()
  phoneNumber: string;

  @Expose()
  @ApiProperty()
  email: string;

  @Expose()
  @ApiProperty()
  login: string;

  @Expose()
  @ApiProperty()
  isActive: boolean;

  @Expose()
  @ApiProperty()
  firstName: string;

  @Expose()
  @ApiProperty()
  lastName: string;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  activeHiringProcessId: string | null;

  @Expose()
  @ApiProperty({ type: () => String, nullable: true })
  patronymic: string | null;

  @Expose()
  @ApiProperty({ type: () => CurrentUserResponseSpace })
  @Type(() => CurrentUserResponseSpace)
  space: CurrentUserResponseSpace;

  @Expose()
  @ApiProperty({ type: () => PersonResponse, nullable: true })
  @Type(() => PersonResponse)
  person?: PersonResponse;

  @Expose()
  @ApiProperty({ type: CurrentUserEmployeeResponse, isArray: true })
  @Type(() => CurrentUserEmployeeResponse)
  employees: CurrentUserEmployeeResponse[];

  @Expose()
  @ApiProperty({ enum: UserRole, enumName: 'EUserRole' })
  role: UserRole;

  @ApiProperty({ type: () => UserPermissionFieldResponse })
  @Expose()
  @Type(() => UserPermissionFieldResponse)
  permissions: UserPermissionFieldResponse;

  @Expose()
  @ApiProperty({ type: () => NqesCertificateShortResponse, isArray: true })
  @Type(() => NqesCertificateShortResponse)
  nqesCertificates: NqesCertificateShortResponse[];
}

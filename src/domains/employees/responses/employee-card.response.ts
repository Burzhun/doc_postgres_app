import { ApiProperty } from '@nestjs/swagger';
import { Expose, Transform, Type } from 'class-transformer';

import {
  NqesIssueIdentificationType,
  RegisterNqesRequestCheckStatus,
} from '../../nqes/entities/nqes-register-request.entity';
import { IssueNqesType } from '../../nqes/nqes.constants';
import { Gender } from '../../people/people.constants';
import { UserPermissionFieldResponse } from '../../users/permissions/permission.types';
import { UserRole } from '../../users/users.constants';

class EmployeeCardResponseOrganization {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  shortName: string;

  @Expose()
  @ApiProperty()
  name: string;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  integrationId: string | null;
}

class EmployeeCardResponseDepartment {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  name: string;
}

class EmployeeCardResponsePosition {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  name: string;
}

class EmployeeCardResponseEmployee {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  dismissedDate: Date | null;

  @Expose()
  @ApiProperty({ type: EmployeeCardResponseOrganization })
  @Type(() => EmployeeCardResponseOrganization)
  organization: EmployeeCardResponseOrganization;

  @Expose()
  @ApiProperty({ type: EmployeeCardResponseDepartment, nullable: true })
  @Type(() => EmployeeCardResponseDepartment)
  department: EmployeeCardResponseDepartment;

  @Expose()
  @ApiProperty({ type: EmployeeCardResponsePosition, nullable: true })
  @Type(() => EmployeeCardResponsePosition)
  position: EmployeeCardResponsePosition;
}

class EmployeeResponseUser {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty({ enum: UserRole, enumName: 'EUserRole' })
  @Expose()
  role: UserRole;

  @ApiProperty()
  @Expose()
  createdAt: Date;

  @ApiProperty({ type: UserPermissionFieldResponse })
  @Expose()
  @Type(() => UserPermissionFieldResponse)
  permissions: UserPermissionFieldResponse;
}

class EmployeeCardResponseInvitation {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  sendAt: Date | null;

  @Expose()
  @ApiProperty()
  type: string;
}

@Expose()
export class EmployeeCardResponseRegisterNqesRequest {
  @ApiProperty()
  eventId: string;

  @ApiProperty({
    enum: RegisterNqesRequestCheckStatus,
    enumName: 'ERegisterNqesRequestCheckStatus',
    nullable: true,
  })
  checkStatus: RegisterNqesRequestCheckStatus | null;

  @ApiProperty()
  completed: boolean;

  @ApiProperty({ enum: IssueNqesType, enumName: 'EIssueNqesType' })
  @Transform(
    ({ value }) => {
      if (value === NqesIssueIdentificationType.EPGU) return IssueNqesType.EPGU;
      if (value === NqesIssueIdentificationType.PERSONAL) return IssueNqesType.PERSONAL;
      return value;
    },
    { toClassOnly: true },
  )
  identificationType: NqesIssueIdentificationType;

  @ApiProperty({ type: Date, nullable: true })
  epguIdentificationStartedAt: Date | null;

  @ApiProperty({ type: String, nullable: true })
  clientError: string | null;

  @ApiProperty({ type: String, nullable: true })
  clientErrorDetail: string | null;

  @ApiProperty({ type: String, nullable: true })
  checkErrors: string | null;
}

@Expose()
export class EmployeeCardResponseNqesCertificate {
  @ApiProperty()
  id: string;

  @ApiProperty()
  validFrom: string;

  @ApiProperty()
  validTo: string;

  @ApiProperty()
  sendPrintFormRequired: boolean;

  @ApiProperty()
  printFormFileId: string;
}

export class EmployeeCardResponse {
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
  @ApiProperty()
  phoneNumber: string;

  @Expose()
  @ApiProperty()
  email: string;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  passportSeries: string | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  passportNumber: string | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  inn: string | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  snils: string | null;

  @Expose()
  @ApiProperty({ enum: Gender, enumName: 'EGender', nullable: true })
  gender: Gender | null;

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  birthDate: Date | null;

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
  @ApiProperty({ type: String, nullable: true })
  nqesApplicationFileId: string | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  passportScanFileId: string | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  consentPdnFileId: string | null;

  @Expose()
  @ApiProperty({ type: EmployeeCardResponseRegisterNqesRequest, isArray: true })
  @Type(() => EmployeeCardResponseRegisterNqesRequest)
  nqesRegisterRequests: EmployeeCardResponseRegisterNqesRequest[];

  @Expose()
  @ApiProperty({ type: EmployeeCardResponseNqesCertificate, isArray: true })
  @Type(() => EmployeeCardResponseNqesCertificate)
  nqesCertificates: EmployeeCardResponseNqesCertificate[];

  @Expose()
  @ApiProperty({ type: EmployeeResponseUser })
  @Type(() => EmployeeResponseUser)
  user: EmployeeResponseUser;

  @Expose()
  @ApiProperty({ type: EmployeeCardResponseEmployee, isArray: true })
  @Type(() => EmployeeCardResponseEmployee)
  employees: EmployeeCardResponseEmployee[];

  @Expose()
  @ApiProperty({ type: EmployeeCardResponseInvitation, isArray: true })
  @Type(() => EmployeeCardResponseInvitation)
  invitations: EmployeeCardResponseInvitation[];
}

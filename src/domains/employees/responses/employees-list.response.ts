import { ApiProperty } from '@nestjs/swagger';
import { Expose, Transform, Type } from 'class-transformer';

class EmployeesListResponseItemOrganization {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  shortName: string;
}

class EmployeesListResponseItemDepartment {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  name: string;
}

class EmployeesListResponseItemPosition {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  name: string;
}

class EmployeesListResponseItemUser {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  role: string;
}

class EmployeesListResponseItemEmployee {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty({ type: Date, nullable: true })
  @Expose()
  dismissedDate: Date | null;

  @ApiProperty({ type: EmployeesListResponseItemPosition, nullable: true })
  @Expose()
  @Type(() => EmployeesListResponseItemDepartment)
  department: EmployeesListResponseItemDepartment | null;

  @ApiProperty({ type: EmployeesListResponseItemOrganization })
  @Expose()
  @Type(() => EmployeesListResponseItemOrganization)
  organization: EmployeesListResponseItemOrganization;

  @ApiProperty({ type: EmployeesListResponseItemPosition, nullable: true })
  @Expose()
  @Type(() => EmployeesListResponseItemPosition)
  position: EmployeesListResponseItemPosition | null;
}

class EmployeesListResponseItem {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  firstName: string;

  @ApiProperty()
  @Expose()
  lastName: string;

  @ApiProperty({ type: String, nullable: true })
  @Expose()
  patronymic: string | null;

  @ApiProperty({ type: String, nullable: true })
  @Expose()
  inn: string | null;

  @ApiProperty({ type: String, nullable: true })
  @Expose()
  snils: string | null;

  @ApiProperty({ type: String, nullable: true })
  @Expose()
  passportSeries: string | null;

  @ApiProperty({ type: String, nullable: true })
  @Expose()
  passportNumber: string | null;

  @ApiProperty({ type: String, nullable: true })
  @Expose()
  issuer: string | null;

  @ApiProperty({ type: Date, nullable: true })
  @Expose()
  birthDate: Date | null;

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  issueDate: Date | null;

  @Expose()
  @ApiProperty({ nullable: true })
  departmentCode: string;

  @ApiProperty()
  @Expose()
  @Transform(({ obj }) => obj.nqesCertificatesCount > 0)
  hasCertificates: boolean;

  @Expose()
  @ApiProperty({ type: EmployeesListResponseItemUser, nullable: true })
  @Type(() => EmployeesListResponseItemUser)
  user: EmployeesListResponseItemUser;

  @Expose()
  @ApiProperty({ type: EmployeesListResponseItemEmployee, isArray: true })
  @Type(() => EmployeesListResponseItemEmployee)
  employees: EmployeesListResponseItemEmployee[];
}

export class EmployeesListResponse {
  @ApiProperty({ type: EmployeesListResponseItem, isArray: true })
  @Expose()
  @Type(() => EmployeesListResponseItem)
  data: EmployeesListResponseItem[];

  @ApiProperty()
  @Expose()
  total: number;
}

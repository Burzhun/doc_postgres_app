import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

class ColleaguesListResponseItemOrganization {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  shortName: string;
}

class ColleaguesListResponseItemDepartment {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  name: string;
}

class ColleaguesListResponseItemPosition {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  name: string;
}

class ColleaguesListResponseItemUser {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  role: string;
}

class ColleaguesListResponseItemEmployee {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty({ type: Date, nullable: true })
  @Expose()
  dismissedDate: Date | null;

  @ApiProperty({ type: ColleaguesListResponseItemPosition, nullable: true })
  @Expose()
  @Type(() => ColleaguesListResponseItemDepartment)
  department: ColleaguesListResponseItemDepartment | null;

  @ApiProperty({ type: ColleaguesListResponseItemOrganization })
  @Expose()
  @Type(() => ColleaguesListResponseItemOrganization)
  organization: ColleaguesListResponseItemOrganization;

  @ApiProperty({ type: ColleaguesListResponseItemPosition, nullable: true })
  @Expose()
  @Type(() => ColleaguesListResponseItemPosition)
  position: ColleaguesListResponseItemPosition | null;
}

class ColleaguesListResponseItem {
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

  @Expose()
  @ApiProperty({ type: ColleaguesListResponseItemUser, nullable: true })
  @Type(() => ColleaguesListResponseItemUser)
  user: ColleaguesListResponseItemUser;

  @Expose()
  @ApiProperty({ type: ColleaguesListResponseItemEmployee, isArray: true })
  @Type(() => ColleaguesListResponseItemEmployee)
  employees: ColleaguesListResponseItemEmployee[];
}

export class ColleaguesListResponse {
  @ApiProperty({ type: ColleaguesListResponseItem, isArray: true })
  @Expose()
  @Type(() => ColleaguesListResponseItem)
  data: ColleaguesListResponseItem[];

  @ApiProperty()
  @Expose()
  total: number;
}

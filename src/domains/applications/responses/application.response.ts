import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { FileResponse } from '../../../files/responses/file.response';
import {
  swaggerDateStringExample,
  swaggerDateTimeStringExample,
} from '../../../shared/constants/swagger-examples.constants';
import { ApplicationTypeListItemResponse } from '../../applications-types/responses/application-type-list-item.response';
import { CommentResponse } from '../../comments/responses/comment.response';
import { OrganizationCompactResponse } from '../../organizations/responses/organization.response';
import { RelatedEntityResponse } from '../../relations/responses/relations.response';
import { RouteResponse } from '../../routes/responses/route.response';

class ApplicationResponseEmployeePosition {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  name: string;
}

class ApplicationResponseEmployeeDepartment {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  name: string;
}

class ApplicationResponseEmployeeOrganization {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  shortName: string;
}

class ApplicationResponsePersonEmployee {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({ type: ApplicationResponseEmployeeOrganization })
  @Type(() => ApplicationResponseEmployeeOrganization)
  organization: ApplicationResponseEmployeeOrganization;

  @Expose()
  @ApiProperty({ type: ApplicationResponseEmployeeDepartment, nullable: true })
  @Type(() => ApplicationResponseEmployeeDepartment)
  department: ApplicationResponseEmployeeDepartment | null;

  @Expose()
  @ApiProperty({ type: ApplicationResponseEmployeePosition, nullable: true })
  @Type(() => ApplicationResponseEmployeePosition)
  position: ApplicationResponseEmployeePosition | null;
}

class ApplicationResponsePerson {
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
  @ApiProperty({ type: ApplicationResponsePersonEmployee, isArray: true })
  @Type(() => ApplicationResponsePersonEmployee)
  employees: ApplicationResponsePersonEmployee[];
}

export class ApplicationResponseEmployee {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({ type: ApplicationResponsePerson })
  @Type(() => ApplicationResponsePerson)
  person: ApplicationResponsePerson;

  @Expose()
  @ApiProperty({ type: OrganizationCompactResponse })
  @Type(() => OrganizationCompactResponse)
  organization: OrganizationCompactResponse;
}

export class ApplicationResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({ example: swaggerDateStringExample })
  date: string;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  notice: string | null;

  @Expose()
  @ApiProperty({ type: () => ApplicationTypeListItemResponse })
  @Type(() => ApplicationTypeListItemResponse)
  applicationType: ApplicationTypeListItemResponse;

  @Expose()
  @ApiProperty({ type: ApplicationResponseEmployee })
  @Type(() => ApplicationResponseEmployee)
  employee: ApplicationResponseEmployee;

  @Expose()
  @ApiProperty({ type: ApplicationResponsePerson, nullable: true })
  @Type(() => ApplicationResponsePerson)
  responsible: ApplicationResponsePerson | null;

  @Expose()
  @ApiProperty({ type: FileResponse })
  @Type(() => FileResponse)
  file: FileResponse;

  @Expose()
  @ApiProperty({ type: FileResponse })
  @Type(() => FileResponse)
  printFormFile: FileResponse;

  @Expose()
  @ApiProperty({ type: () => RouteResponse })
  @Type(() => RouteResponse)
  route: RouteResponse;

  @Expose()
  @ApiProperty({ type: () => FileResponse, isArray: true })
  @Type(() => FileResponse)
  attachments: FileResponse[];

  @Expose()
  @ApiProperty({ type: () => CommentResponse, isArray: true })
  @Type(() => CommentResponse)
  comments: CommentResponse[];

  @Expose()
  @ApiProperty({ type: RelatedEntityResponse, isArray: true })
  @Type(() => RelatedEntityResponse)
  related: RelatedEntityResponse[];

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  rejectedAt: Date | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  rejectReason: string | null;

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  flowCompletedAt: Date | null;

  @Expose()
  @ApiProperty({ type: Date, example: swaggerDateTimeStringExample })
  createdAt: Date;

  @Expose()
  @ApiProperty({ type: Date, example: swaggerDateTimeStringExample })
  updatedAt: Date;

  @Expose()
  @ApiProperty({ type: Date, example: swaggerDateTimeStringExample, nullable: true })
  deletedAt: Date | null;
}

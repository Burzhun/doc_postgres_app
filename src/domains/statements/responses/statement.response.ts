import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { FileResponse } from 'src/files/responses/file.response';

import { swaggerDateTimeStringExample } from '../../../shared/constants/swagger-examples.constants';
import { OrganizationCompactResponse } from '../../organizations/responses/organization.response';
import { PersonCompactResponse } from '../../people/responses/person.response';
import { RelatedEntityResponse } from '../../relations/responses/relations.response';
import { EStatementStatus, StatementAnswerType } from '../entities/statement.entity';

import { StatementTypeItemResponse } from './statement-list-item.response';

export class EmployeeResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  position: string;

  @Expose()
  @ApiProperty()
  department: string;
}

export class StatementRequestResponse {
  @Expose()
  @ApiProperty({ type: () => FileResponse })
  @Type(() => FileResponse)
  file: FileResponse;

  @Expose()
  @ApiProperty({ type: () => FileResponse })
  @Type(() => FileResponse)
  printFormFile: FileResponse;

  @Expose()
  @ApiProperty()
  createdAt: Date;
}

export class StatementAnswerResponse {
  @Expose()
  @ApiProperty()
  fileId: string;

  @Expose()
  @ApiProperty()
  printFormFile: string;

  @Expose()
  @ApiProperty({ example: swaggerDateTimeStringExample })
  createdAt: string;
}

export class StatementResponse {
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
  @ApiProperty({ type: PersonCompactResponse, nullable: false })
  @Type(() => PersonCompactResponse)
  person: PersonCompactResponse;

  @Expose()
  @ApiProperty({ enum: EStatementStatus, enumName: 'EStatementStatus' })
  status: EStatementStatus;

  @Expose()
  @ApiProperty({ type: OrganizationCompactResponse })
  @Type(() => OrganizationCompactResponse)
  organization: OrganizationCompactResponse;

  @Expose()
  @ApiProperty({ type: EmployeeResponse })
  @Type(() => EmployeeResponse)
  employee: EmployeeResponse;

  @Expose()
  @ApiProperty({ enum: StatementAnswerType, enumName: 'StatementAnswerType' })
  answerType: StatementAnswerType;

  @Expose()
  @ApiProperty()
  sendOnMail: string;

  @Expose()
  @ApiProperty({ type: 'string', nullable: true })
  comment: string | null;

  @Expose()
  @ApiProperty({ type: StatementRequestResponse })
  @Type(() => StatementRequestResponse)
  request: StatementRequestResponse;

  @Expose()
  @ApiProperty({ type: 'string', example: swaggerDateTimeStringExample, nullable: true })
  startedWorkAt: string | null;

  @Expose()
  @ApiProperty({ type: PersonCompactResponse, nullable: true })
  @Type(() => PersonCompactResponse)
  responsiblePerson: PersonCompactResponse | null;

  @Expose()
  @ApiProperty({ type: PersonCompactResponse, nullable: true })
  @Type(() => PersonCompactResponse)
  signerPerson: PersonCompactResponse | null;

  @Expose()
  @ApiProperty({ type: StatementRequestResponse, nullable: true })
  @Type(() => StatementRequestResponse)
  answer: StatementRequestResponse | null;

  @Expose()
  @ApiProperty({ type: RelatedEntityResponse, isArray: true })
  @Type(() => RelatedEntityResponse)
  related: RelatedEntityResponse[];

  @Expose()
  @ApiProperty({ type: 'string', example: swaggerDateTimeStringExample, nullable: true })
  flowCompletedAt: string | null;

  @Expose()
  @ApiProperty({ type: 'string', example: swaggerDateTimeStringExample, nullable: true })
  sendOnSigningAt: string | null;

  @Expose()
  @ApiProperty({ type: 'string', example: swaggerDateTimeStringExample, nullable: true })
  rejectReason: string | null;

  @Expose()
  @ApiProperty({ type: 'string', example: swaggerDateTimeStringExample, nullable: true })
  rejectedAt: string | null;
}

import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { FileResponse } from 'src/files/responses/file.response';

import {
  EmployeeCardResponseNqesCertificate,
  EmployeeCardResponseRegisterNqesRequest,
} from '../../../employees/responses/employee-card.response';
import { Gender } from '../../../people/people.constants';
import { UserIdResponse } from '../../../users/responses/current-user.response';

export class CandidateResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({
    type: () => UserIdResponse,
    nullable: true,
    description: 'Аккаунт кандидата. null, если еще не зарегистрирован.',
  })
  @Type(() => UserIdResponse)
  user: UserIdResponse | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  firstName: string | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  lastName: string | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  patronymic: string | null;

  @Expose()
  @ApiProperty()
  noPatronymic: boolean;

  @Expose()
  @ApiProperty({ enum: Gender, enumName: 'EGender' })
  gender: Gender;

  @Expose()
  @ApiProperty({ type: Date, nullable: true })
  birthDate: Date | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  status: Gender | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  email: string | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  phoneNumber: string | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  passportSeries: string | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  passportNumber: string | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  passportIssuer: string | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  passportIssueDate: Date | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  passportDepartmentCode: string | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  birthPlace: string | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  inn: string | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  snils: string | null;

  @Expose()
  @ApiProperty({ type: EmployeeCardResponseRegisterNqesRequest, isArray: true })
  @Type(() => EmployeeCardResponseRegisterNqesRequest)
  nqesRegisterRequests: EmployeeCardResponseRegisterNqesRequest[];

  @Expose()
  @ApiProperty({ type: EmployeeCardResponseNqesCertificate, isArray: true })
  @Type(() => EmployeeCardResponseNqesCertificate)
  nqesCertificates: EmployeeCardResponseNqesCertificate[];

  @Expose()
  @ApiProperty({ type: FileResponse, nullable: true })
  @Type(() => FileResponse)
  nqesApplicationFile: FileResponse | null;

  @Expose()
  @ApiProperty({ type: FileResponse, nullable: true })
  @Type(() => FileResponse)
  passportScanFile: FileResponse | null;

  @Expose()
  @ApiProperty({ type: FileResponse, nullable: true })
  @Type(() => FileResponse)
  consentPdnFile: FileResponse | null;
}

export class CandidateCompactResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  firstName: string | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  lastName: string | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  patronymic: string | null;
}

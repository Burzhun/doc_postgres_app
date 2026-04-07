import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { PositionResponse } from '../../positions/responses/position.response';

export class PersonEmployeeResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({ type: () => PositionResponse, nullable: true })
  @Type(() => PositionResponse)
  position: PositionResponse | null;
}

export class PersonResponse {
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
  @ApiProperty()
  snils: string;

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
  patronymic: string | null;

  @Expose()
  @ApiProperty({ type: PersonEmployeeResponse, isArray: true })
  @Type(() => PersonEmployeeResponse)
  employees: PersonEmployeeResponse[];
}

class UserResponse {
  @Expose()
  @ApiProperty()
  id: string;
}

export class PersonResponseWithUser {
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
  @ApiProperty()
  snils: string;

  @Expose()
  @ApiProperty()
  email: string;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  patronymic: string | null;

  @Expose()
  @ApiProperty({ type: UserResponse, nullable: true })
  @Type(() => UserResponse)
  user: UserResponse | null;
}

export class PersonCompactResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  firstName: string;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  patronymic: string | null;

  @Expose()
  @ApiProperty()
  lastName: string;

  @Expose()
  @ApiProperty()
  email: string;
}

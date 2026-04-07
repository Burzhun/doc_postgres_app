import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

import { SubstitutorEntity, SubstitutorType } from '../entities/substitutor.entity';

class SubstitutorsListItemResponseEmployee {
  @Expose()
  @ApiProperty()
  organizationName: string;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  departmentName: string | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  positionName: string | null;

  constructor(v: {
    organizationName: string;
    departmentName: string | null;
    positionName: string | null;
  }) {
    this.organizationName = v.organizationName;
    this.departmentName = v.departmentName;
    this.positionName = v.positionName;
  }
}

export class SubstitutorsListItemResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  substitutorUserId: string;

  @Expose()
  @ApiProperty({ type: Date })
  dateFrom: Date;

  @Expose()
  @ApiProperty({ type: Date })
  dateTo: Date;

  @Expose()
  @ApiProperty({ enum: SubstitutorType, enumName: 'ESubstitutorType', isArray: true })
  types: SubstitutorType[];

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
  @ApiProperty()
  firstName: string;

  @Expose()
  @ApiProperty()
  lastName: string;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  patronymic: string | null;

  @Expose()
  @ApiProperty({ type: SubstitutorsListItemResponseEmployee, isArray: true })
  @Type(() => SubstitutorsListItemResponseEmployee)
  employees: SubstitutorsListItemResponseEmployee[];

  constructor(v: SubstitutorEntity) {
    this.id = v.id;
    this.substitutorUserId = v.substitutorUser!.id;
    this.dateFrom = v.dateFrom;
    this.dateTo = v.dateTo;
    this.types = v.types;
    this.passportSeries = v.substitutorUser!.person!.passportSeries!;
    this.passportNumber = v.substitutorUser!.person!.passportNumber!;
    this.inn = v.substitutorUser!.person!.inn!;
    this.snils = v.substitutorUser!.person!.snils!;
    this.firstName = v.substitutorUser!.person!.firstName!;
    this.lastName = v.substitutorUser!.person!.lastName!;
    this.patronymic = v.substitutorUser!.person!.patronymic!;

    this.employees = v.substitutorUser!.person!.employees!.map(
      (e) =>
        new SubstitutorsListItemResponseEmployee({
          organizationName: e.organization!.shortName,
          departmentName: e.department!.name,
          positionName: e.position!.name,
        }),
    );
  }
}

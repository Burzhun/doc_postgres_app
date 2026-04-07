import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

import { SubstitutorType } from '../entities/substitutor.entity';

export class SubstitutorResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty({ enum: SubstitutorType, enumName: 'ESubstitutorType', isArray: true })
  types: SubstitutorType[];

  @Expose()
  @ApiProperty()
  dateFrom: Date;

  @Expose()
  @ApiProperty()
  dateTo: Date;

  @Expose()
  @ApiProperty()
  substitutorUserId: string;

  @Expose()
  @ApiProperty()
  userId: string;
}

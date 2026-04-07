import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

import { UserRole } from '../users.constants';

export class UsersListItem {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  personId: string;

  @Expose()
  @ApiProperty()
  firstName: string;

  @Expose()
  @ApiProperty()
  lastName: string;

  @Expose()
  @ApiProperty({ enum: UserRole, enumName: 'EUserRole' })
  role: UserRole;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  patronymic: string | null;
}

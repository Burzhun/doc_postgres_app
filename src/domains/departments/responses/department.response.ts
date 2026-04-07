import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class DepartmentResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  name: string;

  @Expose()
  @ApiProperty()
  organizationId: string;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  parentId: string | null;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  managerId: string | null;

  @Expose()
  @ApiProperty()
  isBranch: boolean;
}

export class DepartmentCompactResponse {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  name: string;
}

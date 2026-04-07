import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsUUID } from 'class-validator';

import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';

export class CreateEmployeeDto {
  @IsUUID()
  @IsOptional()
  externalId?: string;

  @ApiProperty()
  @IsUUID()
  organizationId: string;

  @ApiProperty({ type: 'string', nullable: true })
  @IsDateString({ strict: true })
  @IsNullable()
  dismissedDate: string | null;

  @ApiProperty({ type: 'string', nullable: true })
  @IsDateString({ strict: true })
  @IsNullable()
  employmentDate: string | null;

  @ApiProperty()
  @IsUUID()
  departmentId: string;

  @ApiProperty()
  @IsUUID()
  positionId?: string;

  @ApiProperty()
  @IsUUID()
  personId: string;
}

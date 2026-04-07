import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';

export class CreateDepartmentDto {
  @IsUUID()
  @IsOptional()
  @IsNullable()
  externalId?: string | null;

  @ApiProperty()
  @MaxLength(255)
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty()
  @IsUUID()
  organizationId: string;

  @ApiProperty({ nullable: true, type: String })
  @IsUUID()
  @IsNullable()
  parentId: string | null;

  @ApiProperty({ nullable: true, type: String })
  @IsUUID()
  @IsNullable()
  managerId: string | null;

  @ApiProperty()
  @IsBoolean()
  isBranch: boolean;
}

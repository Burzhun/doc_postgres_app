import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import { IsNullable } from '../../../shared/decorators/is-nullable.decorator';

export class UpdateDepartmentDto {
  @ApiPropertyOptional()
  @MaxLength(255)
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  organizationId?: string;

  @ApiPropertyOptional({ nullable: true, type: String })
  @IsUUID()
  @IsOptional()
  @IsNullable()
  parentId?: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  @IsUUID()
  @IsOptional()
  @IsNullable()
  managerId?: string | null;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  isBranch?: boolean;
}

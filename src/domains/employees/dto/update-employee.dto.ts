import { IsOptional, IsUUID } from 'class-validator';

export class UpdateEmployeeDto {
  @IsUUID()
  @IsOptional()
  organizationId?: string;

  @IsUUID()
  @IsOptional()
  departmentId?: string;

  @IsUUID()
  @IsOptional()
  positionId?: string;
}

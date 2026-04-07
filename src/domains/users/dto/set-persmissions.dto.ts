import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNotEmpty } from 'class-validator';

import { UserPermissionFieldResponse } from '../permissions/permission.types';

export class SetUserPermissionsDto {
  @ApiProperty({ type: UserPermissionFieldResponse })
  @Type(() => UserPermissionFieldResponse)
  @IsNotEmpty()
  permissions: UserPermissionFieldResponse;
}

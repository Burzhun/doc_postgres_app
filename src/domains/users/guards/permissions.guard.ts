import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { UserEntity } from '../entities/user.entity';
import { IPermissions } from '../permissions/permission.types';
import { UserRole } from '../users.constants';
import { checkPermission } from '../users.utils';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  matchRoles(roles: string[], permissions: IPermissions | null) {
    if (!permissions || roles.find((role) => !checkPermission(role, permissions))) return false;
    return true;
  }

  canActivate(context: ExecutionContext): boolean {
    const permissions =
      this.reflector.get<string[]>('permissions', context.getHandler()) ??
      this.reflector.get<string[]>('permissions', context.getClass());
    if (!permissions) {
      return true;
    }
    const request = context.switchToHttp().getRequest();
    const user: UserEntity = request.user;
    if (user.role === UserRole.ADMIN) {
      return true;
    }

    return this.matchRoles(permissions, user.permissions);
  }
}

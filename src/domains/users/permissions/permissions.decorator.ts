import { SetMetadata } from '@nestjs/common';

import { PermissionKey } from './permission.types';

export const Permissions = (...args: PermissionKey[]) => SetMetadata('permissions', args);

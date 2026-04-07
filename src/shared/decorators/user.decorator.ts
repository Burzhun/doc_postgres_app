import {
  createParamDecorator,
  ExecutionContext,
  InternalServerErrorException,
} from '@nestjs/common';

import { UserEntity } from '../../domains/users/entities/user.entity';
import { IRequestWithUser } from '../types/request-with-user.interface';

export const User = createParamDecorator(
  (data: keyof UserEntity | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest() as IRequestWithUser;
    if (!request.user) {
      throw new InternalServerErrorException();
    }

    return data ? request.user[data] : request.user;
  },
);

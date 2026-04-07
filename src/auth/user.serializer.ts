import { Injectable } from '@nestjs/common';
import { PassportSerializer } from '@nestjs/passport';

import { UserEntity } from '../domains/users/entities/user.entity';
import { UsersService } from '../domains/users/users.service';

@Injectable()
export class UserSerializer extends PassportSerializer {
  constructor(private usersService: UsersService) {
    super();
  }

  serializeUser(user: UserEntity, done: Function) {
    if (user) {
      return done(null, user.login);
    }

    return done(`Could not serialize user: user could not be found`, null);
  }

  async deserializeUser(login: string, done: Function) {
    const user = await this.usersService.findByLogin(login);

    if (!user) {
      return done(`Could not deserialize user: user with ${login} could not be found`, null);
    }

    done(null, user);
  }
}

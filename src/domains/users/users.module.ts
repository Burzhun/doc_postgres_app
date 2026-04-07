import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { PeopleModule } from '../people/people.module';
import { SpacesModule } from '../spaces/spaces.module';

import { ChangePasswordToken } from './entities/password-token.entity';
import { UserEntity } from './entities/user.entity';
import { TokensService } from './password-tokens.service';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserEntity, ChangePasswordToken]),
    forwardRef(() => SpacesModule),
    PeopleModule,
  ],
  providers: [UsersService, TokensService],
  controllers: [UsersController],
  exports: [UsersService],
})
export class UsersModule {}

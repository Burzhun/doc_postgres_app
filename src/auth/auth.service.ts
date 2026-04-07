import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectEntityManager } from '@nestjs/typeorm';
import bcrypt from 'bcrypt';
import { EntityManager } from 'typeorm';

import { HiringProcessEntity } from '../domains/hiring/process/entities/hiring-process.entity';
import { UsersService } from '../domains/users/users.service';

import { BAD_CREDENTIALS_ERROR } from './auth.constants';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    @InjectEntityManager() private readonly em: EntityManager,
  ) {}

  async validateUser(login: string, password: string) {
    const user = await this.usersService.findByLogin(login);

    if (!user || !user.password || !user.isActive) {
      throw new BadRequestException(BAD_CREDENTIALS_ERROR);
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) {
      throw new BadRequestException(BAD_CREDENTIALS_ERROR);
    }

    return user;
  }

  async getActiveHiringProcessId(userId: string): Promise<string | null> {
    const hiringProcess = await this.em.findOne(HiringProcessEntity, {
      where: { candidate: { user: { id: userId } } },
    });

    if (hiringProcess && !hiringProcess.finishedAt) {
      return hiringProcess.id;
    }

    return null;
  }
}

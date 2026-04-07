import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ChangePasswordToken } from './entities/password-token.entity';

@Injectable()
export class TokensService {
  private readonly passwordTokenTime: number;

  constructor(
    private configService: ConfigService,
    @InjectRepository(ChangePasswordToken) private repo: Repository<ChangePasswordToken>,
  ) {
    this.passwordTokenTime = this.configService.get('CHANGE_PASSWORD_TOKEN_LIFETIME') || 3600;
  }

  async generateToken(login: string) {
    const createDate = new Date();
    const expiredTime = new Date(createDate.getTime() + this.passwordTokenTime * 1000);
    const token = this.repo.create({
      login,
      createdAt: createDate,
      expiredAt: expiredTime,
      isActive: true,
    });
    const newToken = await this.repo.save(token);
    return newToken;
  }

  async getToken(token: string) {
    try {
      const passwordToken = await this.repo.findOne({
        where: {
          id: token,
        },
      });
      return passwordToken;
    } catch {
      throw new BadRequestException('Недействительная ссылка');
    }
  }

  async checkTokenValid(passwordToken: ChangePasswordToken | null) {
    if (!passwordToken) throw new BadRequestException('Недействительная ссылка');
    if (!passwordToken.isActive) throw new BadRequestException('Ссылка уже была активирована');
    const now = new Date();
    if (now < passwordToken.expiredAt) {
      return { active: true };
    } else throw new BadRequestException('Время действия ссылки закончилось. Попробуйте еще раз.');
  }
}

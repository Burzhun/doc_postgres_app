import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { UserEntity } from '../users/entities/user.entity';

import { CreateSubstitutorDto } from './dto/create-substitutor.dto';
import { UpdateSubstitutorDto } from './dto/update-substitutor.dto';
import { SubstitutorEntity } from './entities/substitutor.entity';

@Injectable()
export class SubstitutorsService {
  constructor(
    @InjectRepository(SubstitutorEntity) private repo: Repository<SubstitutorEntity>,
    @InjectRepository(UserEntity) private usersRepo: Repository<UserEntity>,
  ) {}

  async create(spaceId: string, dto: CreateSubstitutorDto) {
    const substitutedUser = await this.usersRepo.findOneBy({ id: dto.userId, spaceId });
    if (!substitutedUser) {
      throw new NotFoundException();
    }

    const substitutorUser = await this.usersRepo.findOneBy({ id: dto.substitutorUserId, spaceId });
    if (!substitutorUser) {
      throw new NotFoundException();
    }

    if (dto.substitutorUserId === dto.userId) {
      throw new BadRequestException();
    }

    const substitutor = this.repo.create(dto);
    return this.repo.save(substitutor);
  }

  async update(spaceId: string, id: string, dto: UpdateSubstitutorDto) {
    if (dto.substitutorUserId) {
      const user = await this.usersRepo.findOneBy({
        spaceId,
        id: dto.substitutorUserId,
      });

      if (!user) {
        throw new BadRequestException();
      }
    }

    const substitution = await this.repo.findOneBy({ id });
    if (!substitution) {
      throw new NotFoundException();
    }

    return this.repo.save(this.repo.merge(substitution, dto));
  }

  async delete(id: string) {
    const found = await this.repo.findOneBy({ id });
    if (!found) {
      throw new NotFoundException();
    }

    return this.repo.delete({
      id,
    });
  }

  async findByUserId(spaceId: string, userId: string) {
    const user = await this.usersRepo.findOneBy({ spaceId, id: userId });
    if (!user) {
      throw new NotFoundException();
    }

    return this.repo.find({
      where: {
        userId,
      },
      order: {
        dateFrom: 'DESC',
      },
      relations: {
        substitutorUser: {
          person: {
            employees: {
              department: true,
              organization: true,
              position: true,
            },
          },
        },
      },
      select: {
        id: true,
        dateFrom: true,
        dateTo: true,
        types: true,
        substitutorUser: {
          id: true,
          person: {
            id: true,
            firstName: true,
            lastName: true,
            patronymic: true,
            snils: true,
            inn: true,
            passportSeries: true,
            passportNumber: true,
            employees: {
              id: true,
              department: {
                name: true,
              },
              organization: {
                shortName: true,
              },
              position: {
                name: true,
              },
            },
          },
        },
      },
    });
  }
}

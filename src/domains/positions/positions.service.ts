import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';

import { SpaceEntity } from '../spaces/entities/space.entity';

import { CreatePositionDto } from './dto/create-position.dto';
import { UpdatePositionDto } from './dto/update-position.dto';
import { PositionEntity } from './entities/position.entity';
import { IFindAllPositionsParams } from './interfaces/find-all-positions.interface';

@Injectable()
export class PositionsService {
  constructor(
    @InjectRepository(PositionEntity) private repo: Repository<PositionEntity>,
    @InjectRepository(SpaceEntity) private spacesRepo: Repository<SpaceEntity>,
  ) {}

  async findAll(params: IFindAllPositionsParams) {
    const [data, total] = await this.repo.findAndCount({
      where: {
        spaceId: params.spaceId,
        name: params.name ? ILike(`%${params.name}%`) : undefined,
      },
      take: params.limit,
      skip: params.offset,
      relations: params.relations,
      order: {
        name: 'asc',
      },
    });

    return { data, total };
  }

  async create(spaceId: string, dto: CreatePositionDto) {
    const space = await this.spacesRepo.findOneBy({
      id: spaceId,
    });

    if (!space) {
      throw new BadRequestException('Такого пространства не существует');
    }

    return this.repo.save(
      this.repo.create({
        ...dto,
        spaceId,
      }),
    );
  }

  async update(id: string, spaceId: string, dto: UpdatePositionDto) {
    const position = await this.repo.findOneBy({
      id,
      spaceId,
    });

    if (!position) {
      throw new BadRequestException('Такой должности не существует');
    }

    const space = await this.spacesRepo.findOneBy({
      id: spaceId,
    });

    if (!space) {
      throw new BadRequestException('Такого пространства не существует');
    }

    return this.repo.save(this.repo.merge(position, dto));
  }
}

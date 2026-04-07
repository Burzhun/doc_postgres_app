import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';

import { OrganizationEntity } from '../organizations/entities/organization.entity';

import { CreateDepartmentDto } from './dto/create-department.dto';
import { UpdateDepartmentDto } from './dto/update-department.dto';
import { DepartmentEntity } from './entities/department.entity';
import { IFindAllDepartmentsParams } from './interfaces/find-all-departments.interface';
import { DepartmentErrors } from './departments.constants';

@Injectable()
export class DepartmentsService {
  constructor(
    @InjectRepository(DepartmentEntity) private repo: Repository<DepartmentEntity>,
    @InjectRepository(OrganizationEntity) private orgRepo: Repository<OrganizationEntity>,
  ) {}

  async findAll(params: IFindAllDepartmentsParams) {
    const [data, total] = await this.repo.findAndCount({
      where: {
        organization: {
          spaceId: params.spaceId,
          id: params.organizationId,
        },
        name: params.name ? ILike(`%${params.name}%`) : undefined,
        closed: params.closed,
        parentId: params.parentId,
        managerId: params.managerId,
      },
      take: params.limit,
      skip: params.offset,
      relations: params.relations,
    });

    return {
      data,
      total,
    };
  }

  async create(spaceId: string, dto: CreateDepartmentDto) {
    const organization = await this.orgRepo.findOneBy({ id: dto.organizationId, spaceId });
    if (!organization) {
      throw new BadRequestException(DepartmentErrors.ORGANIZATION_NOT_FOUND);
    }

    return this.repo.save(this.repo.create(dto));
  }

  async update(id: string, spaceId: string, dto: UpdateDepartmentDto) {
    const department = await this.repo.findOneBy({
      id,
      organization: {
        spaceId,
      },
    });

    if (!department) {
      throw new NotFoundException(DepartmentErrors.NOT_FOUND);
    }

    if (dto.organizationId) {
      const organization = await this.orgRepo.findOneBy({ id: dto.organizationId, spaceId });
      if (!organization) {
        throw new BadRequestException(DepartmentErrors.ORGANIZATION_NOT_FOUND);
      }
    }

    return this.repo.save(this.repo.merge(department, dto));
  }
}

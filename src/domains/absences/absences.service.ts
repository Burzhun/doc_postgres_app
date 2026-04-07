import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, IsNull, MoreThan, Repository } from 'typeorm';

import { EmployeeEntity } from '../employees/entities/employee.entity';
import { UserEntity } from '../users/entities/user.entity';

import { CreateAbsenceDto } from './dto/create-absence.dto';
import { UpdateAbsenceDto } from './dto/update-absence.dto';
import { AbsenceEntity } from './entities/absence.entity';
import { IFindAllAbsencesParams } from './interfaces/find-all-absences.interface';
import { AbsenceErrors } from './absences.constants';

@Injectable()
export class AbsencesService {
  constructor(@InjectRepository(AbsenceEntity) private repo: Repository<AbsenceEntity>) {}

  async findAll(params: IFindAllAbsencesParams) {
    const qb = this.repo
      .createQueryBuilder('absence')
      .leftJoinAndSelect('absence.employee', 'employee')
      .leftJoinAndSelect('absence.createdByEmployee', 'createdByEmployee')
      .leftJoinAndSelect('employee.person', 'person')
      .leftJoinAndSelect('employee.department', 'department')
      .leftJoinAndSelect('createdByEmployee.person', 'createdPerson')
      .leftJoinAndSelect('createdByEmployee.department', 'createdDepartment')
      .where('absence.spaceId = :spaceId', { spaceId: params.spaceId })
      .orderBy('absence.dateFrom', 'ASC');

    if (params.employeeId) {
      qb.andWhere('absence.employeeId = :employeeId', { employeeId: params.employeeId });
    }

    if (params.departmentId) {
      qb.andWhere('employee.departmentId = :departmentId', { departmentId: params.departmentId });
    }

    if (params.type) {
      qb.andWhere('absence.type = :type', { type: params.type });
    }

    if (params.dateFrom) {
      qb.andWhere('absence.dateTo >= :dateFrom', { dateFrom: params.dateFrom });
    }

    if (params.dateTo) {
      qb.andWhere('absence.dateFrom <= :dateTo', { dateTo: params.dateTo });
    }

    if (params.limit !== undefined) {
      qb.take(params.limit);
    }

    if (params.offset !== undefined) {
      qb.skip(params.offset);
    }

    const [data, total] = await qb.getManyAndCount();
    return { data, total };
  }

  async findById(id: string) {
    const absence = await this.repo.findOne({
      where: { id },
      relations: {
        employee: {
          department: true,
          person: true,
        },
        createdByEmployee: {
          department: true,
          person: true,
        },
      },
    });
    if (!absence) throw new BadRequestException(AbsenceErrors.NOT_FOUND);
    return absence;
  }

  async create(spaceId: string, dto: CreateAbsenceDto, user: UserEntity) {
    if (dto.dateFrom > dto.dateTo) {
      throw new BadRequestException(AbsenceErrors.DATE_RANGE_INVALID);
    }
    if (!user.personId) throw new BadRequestException();

    const hasOverlap = await this.checkOverlap(spaceId, dto.employeeId, dto.dateFrom, dto.dateTo);
    if (hasOverlap) {
      throw new BadRequestException(AbsenceErrors.PERIOD_OVERLAP);
    }
    const currentDate = new Date();
    const createdByEmployee = await this.repo.manager.findOne(EmployeeEntity, {
      where: [
        {
          personId: user.personId,
          dismissedDate: MoreThan(currentDate),
        },
        {
          personId: user.personId,
          dismissedDate: IsNull(),
        },
      ],
      order: {
        employmentDate: 'ASC',
      },
      select: { id: true },
    });
    if (!createdByEmployee)
      throw new BadRequestException(AbsenceErrors.CREATED_BY_EMPLOYEE_NOT_FOUND);

    const absence = await this.repo.save(
      this.repo.create({ ...dto, spaceId, createdByEmployeeId: createdByEmployee.id }),
    );
    return this.findById(absence.id);
  }

  async update(id: string, spaceId: string, dto: UpdateAbsenceDto) {
    const absence = await this.repo.findOneBy({ id, spaceId });
    if (!absence) {
      throw new NotFoundException(AbsenceErrors.NOT_FOUND);
    }

    const updatedDateFrom = dto.dateFrom ?? absence.dateFrom;
    const updatedDateTo = dto.dateTo ?? absence.dateTo;

    if (updatedDateFrom > updatedDateTo) {
      throw new BadRequestException(AbsenceErrors.DATE_RANGE_INVALID);
    }

    const hasOverlap = await this.checkOverlap(
      spaceId,
      absence.employeeId,
      updatedDateFrom,
      updatedDateTo,
      id,
    );
    if (hasOverlap) {
      throw new BadRequestException(AbsenceErrors.PERIOD_OVERLAP);
    }
    await this.repo.save(this.repo.merge(absence, dto));
    return this.findById(id);
  }

  async delete(id: string, spaceId: string) {
    const absence = await this.repo.findOneBy({ id, spaceId });
    if (!absence) {
      throw new NotFoundException(AbsenceErrors.NOT_FOUND);
    }

    await this.repo.softRemove(absence);
  }

  private async checkOverlap(
    spaceId: string,
    employeeId: string,
    dateFrom: string,
    dateTo: string,
    excludeId?: string,
  ): Promise<boolean> {
    const query = this.repo
      .createQueryBuilder('absence')
      .where('absence.spaceId = :spaceId', { spaceId })
      .andWhere('absence.employeeId = :employeeId', { employeeId })
      .andWhere(
        new Brackets((qb) => {
          qb.orWhere('absence.dateFrom >= :dateFrom and absence.dateFrom <= :dateTo', {
            dateTo,
            dateFrom,
          });
          qb.orWhere('absence.dateTo >= :dateFrom and absence.dateTo <= :dateTo', {
            dateTo,
            dateFrom,
          });
        }),
      );

    if (excludeId) {
      query.andWhere('absence.id != :excludeId', { excludeId });
    }

    return await query.getExists();
  }
}

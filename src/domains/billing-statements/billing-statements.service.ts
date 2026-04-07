import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import { FileEntity } from '../../files/entities/file.entity';
import { Sync1CBillingStatementItemDto } from '../../integrations/sync-1c/dto/sync-billing-statements.dto';
import { EmployeeEntity } from '../employees/entities/employee.entity';

import { BillingStatementDto } from './dto/billing-statement.dto';
import { BillingStatementEntity } from './entities/billing-statement.entity';
import { BillingStatementErrors } from './billing-statements.constants';

@Injectable()
export class BillingStatementService {
  constructor(
    @InjectRepository(BillingStatementEntity) private repo: Repository<BillingStatementEntity>,
  ) {}

  async save1C(spaceId: string, items: Sync1CBillingStatementItemDto[]) {
    const savingBillings: BillingStatementEntity[] = [];
    const employeeIds = [...new Set(items.map((item) => item.employeeId))];

    const existingEmployees = (
      await this.repo.manager.find(EmployeeEntity, {
        where: {
          externalId: In(employeeIds),
        },
        select: ['id'],
      })
    ).map((e) => e.externalId);
    if (existingEmployees.length !== employeeIds.length) {
      const notFoundEmployees = employeeIds.filter((id) => !existingEmployees.includes(id));
      throw new BadRequestException(notFoundEmployees, {
        cause: new Error(),
        description: BillingStatementErrors.EMPLOYEES_NOT_FOUND,
      });
    }

    const fileIds = [...new Set(items.map((item) => item.fileId))];
    const existingFiles = (
      await this.repo.manager.find(FileEntity, {
        where: {
          id: In(fileIds),
        },
        select: ['id'],
      })
    ).map((e) => e.id);
    if (existingFiles.length !== fileIds.length) {
      const notFoundFiles = fileIds.filter((id) => !existingFiles.includes(id));
      throw new BadRequestException(notFoundFiles, {
        cause: new Error(),
        description: BillingStatementErrors.FILES_NOT_FOUND,
      });
    }

    for (const dto of items) {
      const employee = await this.repo.manager.findOne(EmployeeEntity, {
        where: {
          externalId: dto.employeeId,
        },
      });
      if (!employee) continue;
      let billing = await this.repo.findOne({
        where: {
          employeeId: employee.id,
          year: dto.year,
          month: dto.month,
          spaceId,
        },
      });

      if (billing) {
        billing.fileId = dto.fileId;
      } else {
        billing = this.repo.create({
          employeeId: employee.id,
          fileId: dto.fileId,
          year: dto.year,
          month: dto.month,
          spaceId,
        });
      }

      savingBillings.push(billing);
    }

    await this.repo.save(savingBillings);
  }

  async getBillingStatements(personId?: string, year?: number) {
    const query = this.repo.manager
      .getRepository(EmployeeEntity)
      .createQueryBuilder('employee')
      .leftJoinAndSelect('employee.organization', 'organization')
      .leftJoinAndSelect('employee.department', 'department')
      .leftJoinAndSelect('employee.position', 'position')
      .leftJoinAndSelect('employee.billings', 'billings')
      .where('billings.fileId IS NOT NULL');

    if (personId) {
      query.andWhere('employee.personId = :personId', { personId });
    }

    if (year) {
      query.andWhere('billings.year = :year', { year });
    }

    const employees = await query
      .select([
        'employee.id',
        'employee.dismissedDate',
        'organization.id',
        'organization.shortName',
        'department.id',
        'department.name',
        'position.id',
        'position.name',
        'billings.fileId',
        'billings.year',
        'billings.month',
        'billings.createdAt',
      ])
      .orderBy('billings.year', 'DESC')
      .addOrderBy('billings.month', 'DESC')
      .getMany();

    return employees;
  }

  async create(spaceId: string, items: BillingStatementDto[]) {
    const savingBillings: BillingStatementEntity[] = [];
    const employeeIds = [...new Set(items.map((item) => item.employeeId))];

    const existingEmployees = (
      await this.repo.manager.find(EmployeeEntity, {
        where: {
          id: In(employeeIds),
        },
        select: ['id'],
      })
    ).map((e) => e.externalId);
    if (existingEmployees.length !== employeeIds.length) {
      const notFoundEmployees = employeeIds.filter((id) => !existingEmployees.includes(id));
      throw new BadRequestException(notFoundEmployees, {
        cause: new Error(),
        description: BillingStatementErrors.EMPLOYEES_NOT_FOUND,
      });
    }

    const fileIds = [...new Set(items.map((item) => item.fileId))];
    const existingFiles = (
      await this.repo.manager.find(FileEntity, {
        where: {
          id: In(fileIds),
        },
        select: ['id'],
      })
    ).map((e) => e.id);
    if (existingFiles.length !== fileIds.length) {
      const notFoundFiles = fileIds.filter((id) => !existingFiles.includes(id));
      throw new BadRequestException(notFoundFiles, {
        cause: new Error(),
        description: BillingStatementErrors.FILES_NOT_FOUND,
      });
    }

    for (const dto of items) {
      const employee = await this.repo.manager.findOne(EmployeeEntity, {
        where: {
          id: dto.employeeId,
        },
      });
      if (!employee) continue;
      let billing = await this.repo.findOne({
        where: {
          employeeId: employee.id,
          year: dto.year,
          month: dto.month,
          spaceId,
        },
      });

      if (billing) {
        billing.fileId = dto.fileId;
      } else {
        billing = this.repo.create({
          employeeId: employee.id,
          fileId: dto.fileId,
          year: dto.year,
          month: dto.month,
          spaceId,
        });
      }

      savingBillings.push(billing);
    }

    await this.repo.save(savingBillings);
  }

  async update(spaceId: string, dto: BillingStatementDto) {
    const statement = await this.repo.findOneBy({
      employeeId: dto.employeeId,
      year: dto.year,
      month: dto.month,
      spaceId,
    });
    if (!statement) {
      throw new BadRequestException(BillingStatementErrors.STATEMENT_NOT_FOUND);
    }
    statement.fileId = dto.fileId;
    const saved = await this.repo.save(statement);
    return saved;
  }

  async delete(spaceId: string, dto: BillingStatementDto) {
    const statement = await this.repo.findOneBy({
      employeeId: dto.employeeId,
      year: dto.year,
      month: dto.month,
      spaceId,
    });
    if (!statement) {
      throw new BadRequestException(BillingStatementErrors.STATEMENT_NOT_FOUND);
    }

    const result = await this.repo.delete({
      employeeId: dto.employeeId,
      year: dto.year,
      month: dto.month,
      spaceId,
    });
    if (!result.affected) throw new BadRequestException(BillingStatementErrors.DELETE_FAILED);
  }
}

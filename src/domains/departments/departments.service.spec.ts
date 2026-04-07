import { HttpModule } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';

import { makeEntity } from '../../shared/tests/make-entity';
import { MockedRepository, mockRepository } from '../../shared/tests/mock-repository';
import { OrganizationEntity } from '../organizations/entities/organization.entity';

import { CreateDepartmentDto } from './dto/create-department.dto';
import { UpdateDepartmentDto } from './dto/update-department.dto';
import { DepartmentEntity } from './entities/department.entity';
import { DepartmentErrors } from './departments.constants';
import { DepartmentsService } from './departments.service';

describe('[DepartmentsService]: сервис отделов', () => {
  let departmentsService: DepartmentsService;
  let repo: MockedRepository<DepartmentEntity>;
  let orgRepo: MockedRepository<OrganizationEntity>;

  let spaceId: string;
  let departmentId: string;
  let organizationId: string;

  beforeEach(async () => {
    departmentId = randomUUID();
    spaceId = randomUUID();
    organizationId = randomUUID();

    repo = mockRepository<DepartmentEntity>();
    orgRepo = mockRepository<OrganizationEntity>();

    const module: TestingModule = await Test.createTestingModule({
      imports: [HttpModule],
      providers: [
        ConfigService,
        DepartmentsService,
        {
          provide: getRepositoryToken(DepartmentEntity),
          useValue: repo,
        },
        {
          provide: getRepositoryToken(OrganizationEntity),
          useValue: orgRepo,
        },
      ],
    }).compile();

    departmentsService = module.get<DepartmentsService>(DepartmentsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('[create]: Добавление отдела', () => {
    it('Должен добавить новый отдел', async () => {
      const organization = makeEntity(OrganizationEntity, { id: organizationId });

      orgRepo.findOneBy.mockResolvedValue(organization);

      const dto: CreateDepartmentDto = {
        name: 'name1',
        organizationId,
        parentId: null,
        managerId: null,
        isBranch: false,
      };

      await departmentsService.create(spaceId, dto);

      expect(repo.save).toHaveBeenCalledTimes(1);
      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          organizationId,
          name: dto.name,
        }),
      );
    });
    it('Должен вернуть ошибку - организация не найдена', async () => {
      orgRepo.findOneBy.mockResolvedValue(null);

      const dto: CreateDepartmentDto = {
        name: 'name1',
        organizationId,
        parentId: null,
        managerId: null,
        isBranch: false,
      };

      await expect(async () => {
        await departmentsService.create(spaceId, dto);
      }).rejects.toThrow(DepartmentErrors.ORGANIZATION_NOT_FOUND);
    });
  });

  describe('[update]: Обновление отдела', () => {
    it('Должен обновить отдел', async () => {
      const department = makeEntity(OrganizationEntity, { id: organizationId });

      repo.findOneBy.mockResolvedValue(department);

      const organization = makeEntity(OrganizationEntity, { id: organizationId });

      orgRepo.findOneBy.mockResolvedValue(organization);

      const dto: UpdateDepartmentDto = {
        name: 'name2',
        organizationId,
        parentId: null,
        managerId: null,
        isBranch: false,
      };

      repo.merge.mockReturnValue(dto);

      await departmentsService.update(departmentId, spaceId, dto);

      expect(repo.save).toHaveBeenCalledTimes(1);
      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          organizationId,
          name: dto.name,
        }),
      );
    });

    it('Должен вернуть ошибку - отдел не найден', async () => {
      repo.findOneBy.mockResolvedValue(null);

      const dto: CreateDepartmentDto = {
        name: 'name2',
        organizationId,
        parentId: null,
        managerId: null,
        isBranch: false,
      };

      await expect(async () => {
        await departmentsService.update(departmentId, spaceId, dto);
      }).rejects.toThrow(DepartmentErrors.NOT_FOUND);
    });

    it('Должен вернуть ошибку - организация не найдена', async () => {
      const department = makeEntity(OrganizationEntity, { id: departmentId });

      repo.findOneBy.mockResolvedValue(department);

      orgRepo.findOneBy.mockResolvedValue(null);

      const dto: CreateDepartmentDto = {
        name: 'name2',
        organizationId,
        parentId: null,
        managerId: null,
        isBranch: false,
      };

      await expect(async () => {
        await departmentsService.update(departmentId, spaceId, dto);
      }).rejects.toThrow(DepartmentErrors.ORGANIZATION_NOT_FOUND);
    });
  });
});

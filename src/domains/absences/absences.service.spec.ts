import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';

import { makeEntity } from '../../shared/tests/make-entity';
import { MockedRepository, mockRepository } from '../../shared/tests/mock-repository';
import { EmployeeEntity } from '../employees/entities/employee.entity';
import { UserEntity } from '../users/entities/user.entity';

import { CreateAbsenceDto } from './dto/create-absence.dto';
import { UpdateAbsenceDto } from './dto/update-absence.dto';
import { AbsenceEntity } from './entities/absence.entity';
import { AbsenceErrors, AbsenceType } from './absences.constants';
import { AbsencesService } from './absences.service';

const createMockQueryBuilder = () => ({
  where: jest.fn().mockReturnThis(),
  andWhere: jest.fn().mockReturnThis(),
  leftJoinAndSelect: jest.fn().mockReturnThis(),
  orderBy: jest.fn().mockReturnThis(),
  take: jest.fn().mockReturnThis(),
  skip: jest.fn().mockReturnThis(),
  getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
  getExists: jest.fn().mockResolvedValue(false),
});

describe('[AbsencesService]: сервис отсутствий', () => {
  let absencesService: AbsencesService;
  let repo: MockedRepository<AbsenceEntity>;

  let spaceId: string;
  let employeeId: string;
  let absenceId: string;
  let mockUser: UserEntity;

  beforeEach(async () => {
    spaceId = randomUUID();
    employeeId = randomUUID();
    absenceId = randomUUID();
    mockUser = makeEntity(UserEntity, { personId: randomUUID() });

    repo = mockRepository<AbsenceEntity>();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AbsencesService,
        {
          provide: getRepositoryToken(AbsenceEntity),
          useValue: repo,
        },
      ],
    }).compile();

    absencesService = module.get<AbsencesService>(AbsencesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('[create]: Создание записи отсутствия', () => {
    it('Ручное создание записи отсутствия любого типа — должно создать AbsenceEntity', async () => {
      const mockQb = createMockQueryBuilder();
      repo.createQueryBuilder.mockReturnValue(mockQb);
      repo.manager.findOne.mockResolvedValue(makeEntity(EmployeeEntity, { id: randomUUID() }));
      repo.save.mockResolvedValue({ id: absenceId });
      repo.findOne.mockResolvedValue(makeEntity(AbsenceEntity, { id: absenceId }));

      const dto: CreateAbsenceDto = {
        employeeId,
        type: AbsenceType.VACATION,
        dateFrom: '2024-01-10',
        dateTo: '2024-01-20',
        comment: '',
      };

      await absencesService.create(spaceId, dto, mockUser);

      expect(repo.save).toHaveBeenCalledTimes(1);
      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          employeeId,
          type: AbsenceType.VACATION,
          dateFrom: '2024-01-10',
          dateTo: '2024-01-20',
          spaceId,
        }),
      );
    });

    it('Отсутствие в 1 день (dateFrom = dateTo) — должно создать запись', async () => {
      const mockQb = createMockQueryBuilder();
      repo.createQueryBuilder.mockReturnValue(mockQb);
      repo.manager.findOne.mockResolvedValue(makeEntity(EmployeeEntity, { id: randomUUID() }));
      repo.save.mockResolvedValue({ id: absenceId });
      repo.findOne.mockResolvedValue(makeEntity(AbsenceEntity, { id: absenceId }));

      const dto: CreateAbsenceDto = {
        employeeId,
        type: AbsenceType.DAY_OFF,
        dateFrom: '2024-01-15',
        dateTo: '2024-01-15',
        comment: '',
      };

      await absencesService.create(spaceId, dto, mockUser);

      expect(repo.save).toHaveBeenCalledTimes(1);
    });

    it('Смежные периоды без пересечения — должно создать запись', async () => {
      const mockQb = createMockQueryBuilder();
      mockQb.getExists.mockResolvedValue(false);
      repo.createQueryBuilder.mockReturnValue(mockQb);
      repo.manager.findOne.mockResolvedValue(makeEntity(EmployeeEntity, { id: randomUUID() }));
      repo.save.mockResolvedValue({ id: absenceId });
      repo.findOne.mockResolvedValue(makeEntity(AbsenceEntity, { id: absenceId }));

      const dto: CreateAbsenceDto = {
        employeeId,
        type: AbsenceType.SICK_LEAVE,
        dateFrom: '2024-01-16',
        dateTo: '2024-01-20',
        comment: '',
      };

      await absencesService.create(spaceId, dto, mockUser);

      expect(repo.save).toHaveBeenCalledTimes(1);
    });

    it('Создание с dateFrom > dateTo — должно выбросить исключение', async () => {
      const dto: CreateAbsenceDto = {
        employeeId,
        type: AbsenceType.VACATION,
        dateFrom: '2024-01-20',
        dateTo: '2024-01-10',
        comment: '',
      };

      await expect(absencesService.create(spaceId, dto, mockUser)).rejects.toThrow(
        new BadRequestException(AbsenceErrors.DATE_RANGE_INVALID),
      );
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('Создание с пересечением периодов — должно выбросить исключение', async () => {
      const mockQb = createMockQueryBuilder();
      mockQb.getExists.mockResolvedValue(true);
      repo.createQueryBuilder.mockReturnValue(mockQb);

      const dto: CreateAbsenceDto = {
        employeeId,
        type: AbsenceType.VACATION,
        dateFrom: '2024-01-12',
        dateTo: '2024-01-20',
        comment: '',
      };

      await expect(absencesService.create(spaceId, dto, mockUser)).rejects.toThrow(
        new BadRequestException(AbsenceErrors.PERIOD_OVERLAP),
      );
      expect(repo.save).not.toHaveBeenCalled();
    });
  });

  describe('[update]: Редактирование записи отсутствия', () => {
    it('Редактирование дат отсутствия — должно обновить период', async () => {
      const absence = makeEntity(AbsenceEntity, {
        id: absenceId,
        spaceId,
        employeeId,
        dateFrom: '2024-01-10',
        dateTo: '2024-01-15',
      });

      repo.findOneBy.mockResolvedValue(absence);

      const mockQb = createMockQueryBuilder();
      repo.createQueryBuilder.mockReturnValue(mockQb);

      const dto: UpdateAbsenceDto = {
        dateFrom: '2024-02-01',
        dateTo: '2024-02-10',
      };

      repo.merge.mockReturnValue({ ...absence, ...dto });
      repo.findOne.mockResolvedValue({ ...absence, ...dto });

      await absencesService.update(absenceId, spaceId, dto);

      expect(repo.save).toHaveBeenCalledTimes(1);
      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          dateFrom: '2024-02-01',
          dateTo: '2024-02-10',
        }),
      );
    });

    it('Редактирование с образованием пересечения — должно выбросить исключение', async () => {
      const absence = makeEntity(AbsenceEntity, {
        id: absenceId,
        spaceId,
        employeeId,
        dateFrom: '2024-01-10',
        dateTo: '2024-01-15',
      });

      repo.findOneBy.mockResolvedValue(absence);

      const mockQb = createMockQueryBuilder();
      mockQb.getExists.mockResolvedValue(true);
      repo.createQueryBuilder.mockReturnValue(mockQb);

      const dto: UpdateAbsenceDto = {
        dateFrom: '2024-01-20',
        dateTo: '2024-01-25',
      };

      await expect(absencesService.update(absenceId, spaceId, dto)).rejects.toThrow(
        new BadRequestException(AbsenceErrors.PERIOD_OVERLAP),
      );
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('Отсутствие не найдено — должно выбросить NotFoundException', async () => {
      repo.findOneBy.mockResolvedValue(null);

      await expect(absencesService.update(absenceId, spaceId, {})).rejects.toThrow(
        new NotFoundException(AbsenceErrors.NOT_FOUND),
      );
    });
  });

  describe('[delete]: Удаление записи отсутствия', () => {
    it('Удаление записи — должно выполнить soft delete', async () => {
      const absence = makeEntity(AbsenceEntity, {
        id: absenceId,
        spaceId,
        employeeId,
      });

      repo.findOneBy.mockResolvedValue(absence);
      repo.softRemove.mockResolvedValue({ ...absence, deletedAt: new Date() });

      await absencesService.delete(absenceId, spaceId);

      expect(repo.softRemove).toHaveBeenCalledTimes(1);
      expect(repo.softRemove).toHaveBeenCalledWith(absence);
    });

    it('Отсутствие не найдено — должно выбросить NotFoundException', async () => {
      repo.findOneBy.mockResolvedValue(null);

      await expect(absencesService.delete(absenceId, spaceId)).rejects.toThrow(
        new NotFoundException(AbsenceErrors.NOT_FOUND),
      );
    });
  });

  describe('[findAll]: Получение списка отсутствий', () => {
    it('Фильтрация по периоду — должно вернуть пересекающиеся записи', async () => {
      const absence = makeEntity(AbsenceEntity, {
        id: absenceId,
        spaceId,
        employeeId,
        dateFrom: '2024-01-05',
        dateTo: '2024-01-12',
      });

      const mockQb = createMockQueryBuilder();
      mockQb.getManyAndCount.mockResolvedValue([[absence], 1]);
      repo.createQueryBuilder.mockReturnValue(mockQb);

      const result = await absencesService.findAll({
        spaceId,
        dateFrom: '2024-01-10',
        dateTo: '2024-01-20',
      });

      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(mockQb.andWhere).toHaveBeenCalledWith('absence.dateTo >= :dateFrom', {
        dateFrom: '2024-01-10',
      });
      expect(mockQb.andWhere).toHaveBeenCalledWith('absence.dateFrom <= :dateTo', {
        dateTo: '2024-01-20',
      });
    });

    it('Фильтрация по типу — должно вернуть записи указанного типа', async () => {
      const absence = makeEntity(AbsenceEntity, {
        id: absenceId,
        spaceId,
        employeeId,
        type: AbsenceType.VACATION,
      });

      const mockQb = createMockQueryBuilder();
      mockQb.getManyAndCount.mockResolvedValue([[absence], 1]);
      repo.createQueryBuilder.mockReturnValue(mockQb);

      const result = await absencesService.findAll({
        spaceId,
        type: AbsenceType.VACATION,
      });

      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(mockQb.andWhere).toHaveBeenCalledWith('absence.type = :type', {
        type: AbsenceType.VACATION,
      });
    });
  });
});

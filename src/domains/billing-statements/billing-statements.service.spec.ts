import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { EntityManager } from 'typeorm';

import { Sync1CBillingStatementItemDto } from '../../integrations/sync-1c/dto/sync-billing-statements.dto';
import { makeEntity } from '../../shared/tests/make-entity';
import { MockedRepository, mockRepository } from '../../shared/tests/mock-repository';
import { EmployeeEntity } from '../employees/entities/employee.entity';

import { BillingStatementDto } from './dto/billing-statement.dto';
import { BillingStatementEntity } from './entities/billing-statement.entity';
import { BillingStatementService } from './billing-statements.service';

describe('[BillingStatementService]: сервис расчетных листов', () => {
  let service: BillingStatementService;
  let repo: MockedRepository<BillingStatementEntity>;
  let manager: jest.Mocked<EntityManager>;

  beforeEach(async () => {
    repo = mockRepository<BillingStatementEntity>();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BillingStatementService,
        {
          provide: getRepositoryToken(BillingStatementEntity),
          useValue: repo,
        },
      ],
    }).compile();

    service = module.get(BillingStatementService);

    // manager, который используется как repo.manager
    manager = repo.manager as unknown as jest.Mocked<EntityManager>;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('[getBillingStatements]: получение расчетных листов', () => {
    let qbMock: Record<string, jest.Mock>;

    beforeEach(() => {
      qbMock = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        getMany: jest.fn(),
      };
      (manager as any).getRepository = jest
        .fn()
        .mockReturnValue({ createQueryBuilder: jest.fn().mockReturnValue(qbMock) });
    });

    it('Должен вернуть сотрудников без фильтров', async () => {
      const employees = [makeEntity(EmployeeEntity)];
      qbMock.getMany.mockResolvedValueOnce(employees);

      const result = await service.getBillingStatements();

      expect(qbMock.andWhere).not.toHaveBeenCalled();
      expect(qbMock.getMany).toHaveBeenCalled();
      expect(result).toBe(employees);
    });

    it('Должен применить фильтр по personId', async () => {
      const personId = randomUUID();
      qbMock.getMany.mockResolvedValueOnce([]);

      await service.getBillingStatements(personId);

      expect(qbMock.andWhere).toHaveBeenCalledWith('employee.personId = :personId', { personId });
    });

    it('Должен применить фильтр по year', async () => {
      qbMock.getMany.mockResolvedValueOnce([]);

      await service.getBillingStatements(undefined, 2024);

      expect(qbMock.andWhere).toHaveBeenCalledWith('billings.year = :year', { year: 2024 });
    });

    it('Должен применить оба фильтра: personId и year', async () => {
      const personId = randomUUID();
      qbMock.getMany.mockResolvedValueOnce([]);

      await service.getBillingStatements(personId, 2024);

      expect(qbMock.andWhere).toHaveBeenCalledTimes(2);
      expect(qbMock.andWhere).toHaveBeenCalledWith('employee.personId = :personId', { personId });
      expect(qbMock.andWhere).toHaveBeenCalledWith('billings.year = :year', { year: 2024 });
    });
  });

  describe('[save1C]: сохранение ведомостей из 1C', () => {
    const spaceId = 'space-id';

    it('Должен кинуть ошибку, если не найдены все сотрудники', async () => {
      const items: Sync1CBillingStatementItemDto[] = [
        { employeeId: 'emp-1', fileId: 'file-1', year: 2024, month: 1 } as any,
        { employeeId: 'emp-2', fileId: 'file-2', year: 2024, month: 1 } as any,
      ];

      // никого не нашли
      (manager.find as jest.Mock).mockResolvedValueOnce([]);

      const promise = service.save1C(spaceId, items);
      await expect(promise).rejects.toBeInstanceOf(BadRequestException);
      const error: any = await promise.catch((e) => e);
      const res = error.getResponse() as any;
      // message содержит список не найденных id
      expect(res.message.sort()).toEqual(['emp-1', 'emp-2']);
      expect(error.options?.description).toBe('Работники с такими id не найдены');

      expect(manager.find).toHaveBeenCalledWith(EmployeeEntity, {
        where: {
          externalId: expect.objectContaining({
            _value: ['emp-1', 'emp-2'],
          }),
        }, // In([...])
        select: ['id'],
      });
    });

    it('Должен кинуть ошибку, если не найдены все файлы', async () => {
      const items: Sync1CBillingStatementItemDto[] = [
        { employeeId: 'emp-1', fileId: 'file-1', year: 2024, month: 1 } as any,
        { employeeId: 'emp-1', fileId: 'file-2', year: 2024, month: 1 } as any,
      ];

      // сначала сотрудники
      (manager.find as jest.Mock)
        .mockResolvedValueOnce([
          // имитация существующего сотрудника с externalId
          { id: 'e1', externalId: 'emp-1' } as any,
        ])
        // затем файлы
        .mockResolvedValueOnce([{ id: 'file-1' } as any]); // file-2 не нашли

      const promise = service.save1C(spaceId, items);
      await expect(promise).rejects.toBeInstanceOf(BadRequestException);
      const error: any = await promise.catch((e) => e);
      const res = error.getResponse() as any;
      // message содержит отсутствующий fileId
      expect(res.message).toEqual(['file-2']);
      expect(error.options?.description).toBe('Файлы с такими id не найдены');
    });

    it('Должен обновить существующий расчетный лист и создать новый, затем сохранить все', async () => {
      const items: Sync1CBillingStatementItemDto[] = [
        { employeeId: 'emp-1', fileId: 'file-1', year: 2024, month: 1 } as any,
        { employeeId: 'emp-2', fileId: 'file-2', year: 2024, month: 2 } as any,
      ];

      // Все сотрудники существуют
      (manager.find as jest.Mock)
        .mockResolvedValueOnce([
          { id: 'e1', externalId: 'emp-1' } as any,
          { id: 'e2', externalId: 'emp-2' } as any,
        ])
        // Все файлы существуют
        .mockResolvedValueOnce([{ id: 'file-1' } as any, { id: 'file-2' } as any]);

      // findOne(Employee) по externalId
      (manager.findOne as jest.Mock)
        .mockResolvedValueOnce(makeEntity(EmployeeEntity, { id: 'e1', externalId: 'emp-1' }))
        .mockResolvedValueOnce(makeEntity(EmployeeEntity, { id: 'e2', externalId: 'emp-2' }));

      const existingBilling = makeEntity(BillingStatementEntity, {
        employeeId: 'e1',
        year: 2024,
        month: 1,
        spaceId,
        fileId: 'old-file',
      });

      // repo.findOne для первой — вернём существующую, для второй — null
      (repo.findOne as jest.Mock)
        .mockResolvedValueOnce(existingBilling)
        .mockResolvedValueOnce(null);

      const createdBilling = makeEntity(BillingStatementEntity, {
        employeeId: 'e2',
        year: 2024,
        month: 2,
        spaceId,
        fileId: 'file-2',
      });

      (repo.create as jest.Mock).mockReturnValue(createdBilling);

      (repo.save as jest.Mock).mockResolvedValue([existingBilling, createdBilling]);

      await service.save1C(spaceId, items);

      // существующий должен обновить fileId
      expect(existingBilling.fileId).toBe('file-1');

      // новый создаётся через repo.create
      expect(repo.create).toHaveBeenCalledWith({
        employeeId: 'e2',
        fileId: 'file-2',
        year: 2024,
        month: 2,
        spaceId,
      });

      // оба сохраняются
      expect(repo.save).toHaveBeenCalledWith([existingBilling, createdBilling]);
    });
  });

  describe('[create]: ручное создание расчетных листов', () => {
    const spaceId = 'space-id';

    it('Должен кинуть ошибку, если не найдены все сотрудники', async () => {
      const items: BillingStatementDto[] = [
        { employeeId: 'emp-1', fileId: 'file-1', year: 2024, month: 1 } as any,
        { employeeId: 'emp-2', fileId: 'file-2', year: 2024, month: 1 } as any,
      ];

      (manager.find as jest.Mock).mockResolvedValueOnce([]); // никого не нашли

      const promise = service.create(spaceId, items);
      await expect(promise).rejects.toBeInstanceOf(BadRequestException);
      const error: any = await promise.catch((e) => e);
      const res = error.getResponse() as any;
      expect(res.message.sort()).toEqual(['emp-1', 'emp-2']);
      expect(error.options?.description).toBe('Работники с такими id не найдены');
    });

    it('Должен кинуть ошибку, если не найдены все файлы', async () => {
      const items: BillingStatementDto[] = [
        { employeeId: 'emp-1', fileId: 'file-1', year: 2024, month: 1 } as any,
        { employeeId: 'emp-1', fileId: 'file-2', year: 2024, month: 1 } as any,
      ];

      (manager.find as jest.Mock)
        .mockResolvedValueOnce([
          { id: 'e1', externalId: 'emp-1' } as any, // сотрудники по id (в сервисе есть баг, но мы возвращаем оба поля)
        ])
        .mockResolvedValueOnce([{ id: 'file-1' } as any]); // file-2 отсутствует

      const promise = service.create(spaceId, items);
      await expect(promise).rejects.toBeInstanceOf(BadRequestException);
      const error: any = await promise.catch((e) => e);
      const res = error.getResponse() as any;
      expect(res.message).toEqual(['file-2']);
      expect(error.options?.description).toBe('Файлы с такими id не найдены');
    });

    it('Должен обновить существующий лист и создать новый, затем сохранить все', async () => {
      const items: BillingStatementDto[] = [
        { employeeId: 'e1', fileId: 'file-1', year: 2024, month: 1 } as any,
        { employeeId: 'e2', fileId: 'file-2', year: 2024, month: 2 } as any,
      ];

      (manager.find as jest.Mock)
        .mockResolvedValueOnce([{ id: 'e1' } as any, { id: 'e2' } as any])
        .mockResolvedValueOnce([{ id: 'file-1' } as any, { id: 'file-2' } as any]);

      (manager.findOne as jest.Mock)
        .mockResolvedValueOnce(makeEntity(EmployeeEntity, { id: 'e1' }))
        .mockResolvedValueOnce(makeEntity(EmployeeEntity, { id: 'e2' }));

      const existing = makeEntity(BillingStatementEntity, {
        employeeId: 'e1',
        year: 2024,
        month: 1,
        spaceId,
        fileId: 'old-file',
      });

      (repo.findOne as jest.Mock).mockResolvedValueOnce(existing).mockResolvedValueOnce(null);

      const created = makeEntity(BillingStatementEntity, {
        employeeId: 'e2',
        year: 2024,
        month: 2,
        spaceId,
        fileId: 'file-2',
      });

      (repo.create as jest.Mock).mockReturnValue(created);
      (repo.save as jest.Mock).mockResolvedValue([existing, created]);

      await service.create(spaceId, items);

      expect(existing.fileId).toBe('file-1');
      expect(repo.create).toHaveBeenCalledWith({
        employeeId: 'e2',
        fileId: 'file-2',
        year: 2024,
        month: 2,
        spaceId,
      });
      expect(repo.save).toHaveBeenCalledWith([existing, created]);
    });
  });

  describe('[update]: обновление расчетного листа', () => {
    const spaceId = 'space-id';

    it('Должен кинуть ошибку, если лист не найден', async () => {
      const dto: BillingStatementDto = {
        employeeId: 'e1',
        fileId: 'file-1',
        year: 2024,
        month: 1,
      } as any;

      (repo.findOneBy as jest.Mock).mockResolvedValue(null);

      await expect(service.update(spaceId, dto)).rejects.toThrow(
        new BadRequestException('Расчетный лист за данный период не найден'),
      );
    });

    it('Должен обновить fileId и сохранить', async () => {
      const dto: BillingStatementDto = {
        employeeId: 'e1',
        fileId: 'file-new',
        year: 2024,
        month: 1,
      } as any;

      const existing = makeEntity(BillingStatementEntity, {
        employeeId: 'e1',
        year: 2024,
        month: 1,
        spaceId,
        fileId: 'file-old',
      });

      (repo.findOneBy as jest.Mock).mockResolvedValue(existing);
      (repo.save as jest.Mock).mockImplementation(async (s) => s);

      const result = await service.update(spaceId, dto);

      expect(existing.fileId).toBe('file-new');
      expect(repo.save).toHaveBeenCalledWith(existing);
      expect(result).toBe(existing);
    });
  });

  describe('[delete]: удаление расчетного листа', () => {
    const spaceId = 'space-id';

    it('Должен кинуть ошибку, если лист не найден', async () => {
      const dto: BillingStatementDto = {
        employeeId: 'e1',
        fileId: 'f1',
        year: 2024,
        month: 1,
      } as any;

      (repo.findOneBy as jest.Mock).mockResolvedValue(null);

      await expect(service.delete(spaceId, dto)).rejects.toThrow(
        new BadRequestException('Расчетный лист за данный период не найден'),
      );
    });

    it('Должен кинуть ошибку, если delete не повлиял ни на одну строку', async () => {
      const dto: BillingStatementDto = {
        employeeId: 'e1',
        fileId: 'f1',
        year: 2024,
        month: 1,
      } as any;

      (repo.findOneBy as jest.Mock).mockResolvedValue(
        makeEntity(BillingStatementEntity, {
          employeeId: dto.employeeId,
          year: dto.year,
          month: dto.month,
          spaceId,
        }),
      );

      (repo.delete as jest.Mock).mockResolvedValue({ affected: 0 });

      await expect(service.delete(spaceId, dto)).rejects.toThrow(
        new BadRequestException('Произошла ошибка при удалении расчетного листа'),
      );

      expect(repo.delete).toHaveBeenCalledWith({
        employeeId: dto.employeeId,
        year: dto.year,
        month: dto.month,
        spaceId,
      });
    });

    it('Должен успешно удалить лист', async () => {
      const dto: BillingStatementDto = {
        employeeId: 'e1',
        fileId: 'f1',
        year: 2024,
        month: 1,
      } as any;

      (repo.findOneBy as jest.Mock).mockResolvedValue(
        makeEntity(BillingStatementEntity, {
          employeeId: dto.employeeId,
          year: dto.year,
          month: dto.month,
          spaceId,
        }),
      );

      (repo.delete as jest.Mock).mockResolvedValue({ affected: 1 });

      await expect(service.delete(spaceId, dto)).resolves.toBeUndefined();

      expect(repo.delete).toHaveBeenCalledWith({
        employeeId: dto.employeeId,
        year: dto.year,
        month: dto.month,
        spaceId,
      });
    });
  });
});

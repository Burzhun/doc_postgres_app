import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';

import { FilesService } from '../../files/files.service';
import { makeEntity } from '../../shared/tests/make-entity';
import {
  MockedEntityManager,
  MockedRepository,
  mockEntityManager,
  mockRepository,
} from '../../shared/tests/mock-repository';
import { TemplaterService } from '../../templater/templater.service';
import { InvitationsService } from '../invitations/invitations.service';
import { PersonEntity } from '../people/entities/person.entity';
import { PeopleService } from '../people/people.service';
import { SystemTemplatesSettingsEntity } from '../spaces/entities/system-templates-settings.entity';
import { UserEntity } from '../users/entities/user.entity';

import { CreateEmployeeDto } from './dto/create-employee.dto';
import { MakeNqesDocumentDto } from './dto/make-nqes.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { EmployeeEntity } from './entities/employee.entity';
import { EmployeesService } from './employees.service';

describe('[EmployeesService]: сервис сотрудников', () => {
  let service: EmployeesService;
  let employeesRepo: MockedRepository<EmployeeEntity>;
  let peopleService: { findById: jest.Mock };

  const spaceId = 'space-id';
  const employeeId = 'employee-id';
  const personId = 'person-id';
  const userId = 'user-id';

  beforeEach(async () => {
    employeesRepo = mockRepository<EmployeeEntity>();
    peopleService = {
      findById: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmployeesService,
        {
          provide: getRepositoryToken(EmployeeEntity),
          useValue: employeesRepo,
        },
        {
          provide: getRepositoryToken(PersonEntity),
          useValue: mockRepository<PersonEntity>(),
        },
        {
          provide: InvitationsService,
          useValue: { invitePersons: jest.fn() },
        },
        {
          provide: TemplaterService,
          useValue: { fill: jest.fn() },
        },
        {
          provide: FilesService,
          useValue: { getFileById: jest.fn(), uploadFileAsBuffer: jest.fn() },
        },
        {
          provide: PeopleService,
          useValue: peopleService,
        },
      ],
    }).compile();

    service = module.get<EmployeesService>(EmployeesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('[update]: обновление данных сотрудника', () => {
    it('Должен выбросить NotFoundException, если сотрудник не найден', async () => {
      const tx = employeesRepo.manager.getTransactionManager();
      tx.findOneBy.mockResolvedValue(null);

      await expect(service.update(randomUUID(), spaceId, {})).rejects.toThrow(
        new NotFoundException('Такого сотрудника не существует'),
      );
      expect(tx.save).not.toHaveBeenCalled();
    });

    it('Должен выбросить BadRequestException, если должность не найдена', async () => {
      const tx = employeesRepo.manager.getTransactionManager();
      const employee = makeEntity(EmployeeEntity, {});
      tx.findOneBy.mockResolvedValue(employee);
      tx.existsBy.mockResolvedValue(false);

      const dto: UpdateEmployeeDto = { positionId: randomUUID() };

      await expect(service.update(employee.id, spaceId, dto)).rejects.toThrow(
        new BadRequestException('Такой должности не существует'),
      );
    });

    it('Должен выбросить BadRequestException, если отдел не найден', async () => {
      const tx = employeesRepo.manager.getTransactionManager();
      const employee = makeEntity(EmployeeEntity, {});
      tx.findOneBy.mockResolvedValue(employee);
      tx.existsBy.mockResolvedValue(false);

      const dto: UpdateEmployeeDto = { departmentId: randomUUID() };

      await expect(service.update(employee.id, spaceId, dto)).rejects.toThrow(
        new BadRequestException('Такого отдела не существует'),
      );
    });

    it('Должен выбросить BadRequestException, если организация не найдена', async () => {
      const tx = employeesRepo.manager.getTransactionManager();
      const employee = makeEntity(EmployeeEntity, {});
      tx.findOneBy.mockResolvedValue(employee);
      tx.existsBy.mockResolvedValue(false);

      const dto: UpdateEmployeeDto = { organizationId: randomUUID() };

      await expect(service.update(employee.id, spaceId, dto)).rejects.toThrow(
        new BadRequestException('Такой организации не существует'),
      );
    });

    it('Должен вызвать em.merge с правильными аргументами и сохранить результат', async () => {
      const tx = employeesRepo.manager.getTransactionManager();
      const employee = makeEntity(EmployeeEntity, {});
      const dto: UpdateEmployeeDto = {
        positionId: randomUUID(),
        departmentId: randomUUID(),
        organizationId: randomUUID(),
      };
      const merged = makeEntity(EmployeeEntity, { ...employee, ...dto });

      tx.findOneBy.mockResolvedValue(employee);
      tx.existsBy.mockResolvedValue(true);
      (tx.merge as jest.Mock).mockReturnValue(merged);
      tx.save.mockResolvedValue(merged);

      await service.update(employee.id, spaceId, dto);

      expect(tx.merge).toHaveBeenCalledWith(EmployeeEntity, employee, dto);
      expect(tx.save).toHaveBeenCalledWith(merged);
    });

    it('Должен вернуть сохранённого сотрудника', async () => {
      const tx = employeesRepo.manager.getTransactionManager();
      const employee = makeEntity(EmployeeEntity, {});
      const dto: UpdateEmployeeDto = { positionId: randomUUID() };
      const merged = makeEntity(EmployeeEntity, { ...employee, positionId: dto.positionId });

      tx.findOneBy.mockResolvedValue(employee);
      tx.existsBy.mockResolvedValue(true);
      (tx.merge as jest.Mock).mockReturnValue(merged);
      tx.save.mockResolvedValue(merged);

      const result = await service.update(employee.id, spaceId, dto);

      expect(result).toBe(merged);
    });
  });

  describe('[setDismissedDate]: установка даты увольнения', () => {
    it('Должен бросить NotFoundException, если сотрудник не найден', async () => {
      const tx = employeesRepo.manager.getTransactionManager();
      tx.findOneBy.mockResolvedValue(null);

      await expect(service.setDismissedDate(employeeId, spaceId, '2025-07-15')).rejects.toThrow(
        NotFoundException,
      );

      expect(tx.save).not.toHaveBeenCalled();
    });

    it('Должен установить дату увольнения', async () => {
      const tx = employeesRepo.manager.getTransactionManager();
      const user = makeEntity(UserEntity, { id: userId, isActive: true });
      const employee = makeEntity(EmployeeEntity, {
        id: employeeId,
        personId,
        dismissedDate: null,
      });
      const person = makeEntity(PersonEntity, {
        id: personId,
        user,
        employees: [employee],
      });

      tx.findOneBy.mockResolvedValue(employee);
      tx.findOne.mockResolvedValue(person);
      tx.save.mockImplementation((entity) => Promise.resolve(entity));
      peopleService.findById.mockResolvedValue(person);

      await service.setDismissedDate(employeeId, spaceId, '2025-07-15');

      expect(tx.findOneBy).toHaveBeenCalledWith(EmployeeEntity, {
        id: employeeId,
        department: { organization: { spaceId } },
      });
      expect(tx.save).toHaveBeenCalledWith(
        expect.objectContaining({ dismissedDate: '2025-07-15' }),
      );
    });

    it('Должен деактивировать пользователя если все employees уволены', async () => {
      const tx = employeesRepo.manager.getTransactionManager();
      const user = makeEntity(UserEntity, { id: userId, isActive: true });
      const employee = makeEntity(EmployeeEntity, {
        id: employeeId,
        personId,
        dismissedDate: null,
      });
      const person = makeEntity(PersonEntity, {
        id: personId,
        user,
        employees: [{ ...employee, dismissedDate: '2025-07-15' }],
      });

      tx.findOneBy.mockResolvedValue(employee);
      tx.findOne.mockResolvedValue(person);
      tx.save.mockImplementation((entity) => Promise.resolve(entity));
      peopleService.findById.mockResolvedValue(person);

      await service.setDismissedDate(employeeId, spaceId, '2025-07-15');

      expect(tx.save).toHaveBeenCalledWith(expect.objectContaining({ isActive: false }));
    });

    it('Должен активировать пользователя при отмене увольнения', async () => {
      const tx = employeesRepo.manager.getTransactionManager();
      const user = makeEntity(UserEntity, { id: userId, isActive: false });
      const employee = makeEntity(EmployeeEntity, {
        id: employeeId,
        personId,
        dismissedDate: '2025-07-15',
      });
      const person = makeEntity(PersonEntity, {
        id: personId,
        user,
        employees: [{ ...employee, dismissedDate: null }],
      });

      tx.findOneBy.mockResolvedValue(employee);
      tx.findOne.mockResolvedValue(person);
      tx.save.mockImplementation((entity) => Promise.resolve(entity));
      peopleService.findById.mockResolvedValue(person);

      await service.setDismissedDate(employeeId, spaceId, null);

      expect(tx.save).toHaveBeenCalledWith(expect.objectContaining({ isActive: true }));
    });
  });

  describe('[create]: создание сотрудника', () => {
    let em: MockedEntityManager;

    beforeEach(() => {
      em = mockEntityManager();
    });

    it('Должен выбросить BadRequestException, если должность не найдена', async () => {
      em.existsBy.mockResolvedValue(false);

      const dto: CreateEmployeeDto = {
        positionId: randomUUID(),
        personId: randomUUID(),
        organizationId: randomUUID(),
        departmentId: randomUUID(),
        dismissedDate: null,
        employmentDate: null,
      };

      await expect(service.create(spaceId, dto, em as any)).rejects.toThrow(
        new BadRequestException('Такой должности не существует'),
      );
    });

    it('Должен выбросить BadRequestException, если отдел не найден', async () => {
      em.existsBy
        .mockResolvedValueOnce(true) // position ok
        .mockResolvedValueOnce(false); // department not found

      const dto: CreateEmployeeDto = {
        positionId: randomUUID(),
        departmentId: randomUUID(),
        personId: randomUUID(),
        organizationId: randomUUID(),
        dismissedDate: null,
        employmentDate: null,
      };

      await expect(service.create(spaceId, dto, em as any)).rejects.toThrow(
        new BadRequestException('Такого отдела не существует'),
      );
    });

    it('Должен выбросить BadRequestException, если организация не найдена', async () => {
      em.existsBy
        .mockResolvedValueOnce(true) // position ok
        .mockResolvedValueOnce(true) // department ok
        .mockResolvedValueOnce(false); // organization not found

      const dto: CreateEmployeeDto = {
        positionId: randomUUID(),
        departmentId: randomUUID(),
        organizationId: randomUUID(),
        personId: randomUUID(),
        dismissedDate: null,
        employmentDate: null,
      };

      await expect(service.create(spaceId, dto, em as any)).rejects.toThrow(
        new BadRequestException('Такой организации не существует'),
      );
    });

    it('Должен выбросить BadRequestException, если физ. лицо не найдено', async () => {
      em.existsBy
        .mockResolvedValueOnce(true) // position ok
        .mockResolvedValueOnce(true) // department ok
        .mockResolvedValueOnce(true) // organization ok
        .mockResolvedValueOnce(false); // person not found

      const dto: CreateEmployeeDto = {
        positionId: randomUUID(),
        departmentId: randomUUID(),
        organizationId: randomUUID(),
        personId: randomUUID(),
        dismissedDate: null,
        employmentDate: null,
      };

      await expect(service.create(spaceId, dto, em as any)).rejects.toThrow(
        new BadRequestException('Такого физ. лица не существует'),
      );
    });

    it('Должен создать сотрудника с правильными данными и сохранить его', async () => {
      em.existsBy.mockResolvedValue(true);

      const dto: CreateEmployeeDto = {
        positionId: randomUUID(),
        departmentId: randomUUID(),
        organizationId: randomUUID(),
        personId: randomUUID(),
        dismissedDate: null,
        employmentDate: null,
      };
      const created = makeEntity(EmployeeEntity, dto);
      (em.create as jest.Mock).mockReturnValue(created);
      em.save.mockResolvedValue(created);

      const result = await service.create(spaceId, dto, em as any);

      expect(em.create).toHaveBeenCalledWith(EmployeeEntity, dto);
      expect(em.save).toHaveBeenCalledWith(created);
      expect(result).toBe(created);
    });
  });

  describe('[createPersonWithEmployees]: создание физ. лица с местами работы', () => {
    it('Должен создать физ. лицо с правильными данными и сохранить его', async () => {
      const tx = employeesRepo.manager.getTransactionManager();
      const dto: any = {
        firstName: 'Иван',
        lastName: 'Иванов',
        patronymic: 'Иванович',
        email: 'ivan@example.com',
        phoneNumber: '+79001234567',
        inn: '123456789012',
        snils: '12345678901',
        passportSeries: '1234',
        passportNumber: '567890',
        birthdate: '1990-01-01',
        issueDate: '2010-05-01',
        issuer: 'УФМС',
        birthPlace: 'Москва',
        departmentCode: '770-001',
        employees: [],
      };
      const person = makeEntity(PersonEntity, { id: randomUUID() });
      (tx.create as jest.Mock).mockReturnValue(person);
      tx.save.mockResolvedValue(person);

      await service.createPersonWithEmployees(spaceId, dto);

      expect(tx.create).toHaveBeenCalledWith(
        PersonEntity,
        expect.objectContaining({
          firstName: dto.firstName,
          lastName: dto.lastName,
          patronymic: dto.patronymic,
          email: dto.email,
          phoneNumber: dto.phoneNumber,
          spaceId,
        }),
      );
      expect(tx.save).toHaveBeenCalledWith(person);
    });

    it('Должен вызвать create для каждого сотрудника', async () => {
      const tx = employeesRepo.manager.getTransactionManager();
      const personId = randomUUID();
      const person = makeEntity(PersonEntity, { id: personId });
      const employee1 = makeEntity(EmployeeEntity, {});
      const employee2 = makeEntity(EmployeeEntity, {});

      (tx.create as jest.Mock)
        .mockReturnValueOnce(person)
        .mockReturnValueOnce(employee1)
        .mockReturnValueOnce(employee2);
      tx.save.mockResolvedValue(person);
      tx.existsBy.mockResolvedValue(true);

      const orgId1 = randomUUID();
      const orgId2 = randomUUID();
      const dto: any = {
        firstName: 'Иван',
        lastName: 'Иванов',
        patronymic: null,
        email: 'ivan@example.com',
        phoneNumber: '+79001234567',
        inn: '123456789012',
        snils: '12345678901',
        passportSeries: '1234',
        passportNumber: '567890',
        birthdate: null,
        issueDate: null,
        issuer: 'УФМС',
        birthPlace: 'Москва',
        departmentCode: '770-001',
        employees: [
          { organizationId: orgId1, departmentId: randomUUID(), positionId: randomUUID() },
          { organizationId: orgId2, departmentId: randomUUID(), positionId: randomUUID() },
        ],
      };

      await service.createPersonWithEmployees(spaceId, dto);

      const employeeCreateCalls = (tx.create as jest.Mock).mock.calls.filter(
        ([cls]) => cls === EmployeeEntity,
      );
      expect(employeeCreateCalls).toHaveLength(2);
    });
  });

  describe('[sendInvitations]: отправка приглашений', () => {
    it('Должен вызвать invitePersons с правильными аргументами', async () => {
      const dto: any = { personsIds: [randomUUID(), randomUUID()], notifyChannel: 'EMAIL' };

      await service.sendInvitations(spaceId, dto);

      expect((service as any).invitationsService.invitePersons).toHaveBeenCalledWith(
        spaceId,
        dto.personsIds,
        dto.notifyChannel,
      );
    });
  });

  describe('[makeNqesIssueApplication]: формирование заявления на выпуск УНЭП', () => {
    const dto: MakeNqesDocumentDto = { employeeId: randomUUID() };

    it('Должен выбросить BadRequestException, если шаблон не найден', async () => {
      const tx = employeesRepo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(null);

      await expect(service.makeNqesIssueApplication(spaceId, dto)).rejects.toThrow(
        new BadRequestException('Нет шаблона в системных настройках'),
      );
    });

    it('Должен выбросить BadRequestException, если шаблон есть но без fileId', async () => {
      const tx = employeesRepo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(makeEntity(SystemTemplatesSettingsEntity, { fileId: null }));

      await expect(service.makeNqesIssueApplication(spaceId, dto)).rejects.toThrow(
        new BadRequestException('Нет шаблона в системных настройках'),
      );
    });

    it('Должен выбросить BadRequestException, если работник не найден', async () => {
      const tx = employeesRepo.manager.getTransactionManager();
      tx.findOne
        .mockResolvedValueOnce(makeEntity(SystemTemplatesSettingsEntity, { fileId: randomUUID() }))
        .mockResolvedValueOnce(null);

      await expect(service.makeNqesIssueApplication(spaceId, dto)).rejects.toThrow(
        new BadRequestException('Работник не найден'),
      );
    });

    it('Должен выбросить BadRequestException, если у работника нет организации', async () => {
      const tx = employeesRepo.manager.getTransactionManager();
      const employee = makeEntity(EmployeeEntity, { organization: undefined });
      tx.findOne
        .mockResolvedValueOnce(makeEntity(SystemTemplatesSettingsEntity, { fileId: randomUUID() }))
        .mockResolvedValueOnce(employee);
      (service as any).filesService.getFileById.mockResolvedValue({
        filename: 'template.docx',
        body: { transformToByteArray: jest.fn().mockResolvedValue(new Uint8Array()) },
      });

      await expect(service.makeNqesIssueApplication(spaceId, dto)).rejects.toThrow(
        new BadRequestException('Организация не найдена'),
      );
    });

    it('Должен выбросить BadRequestException, если у организации нет лица, действующего без доверенности', async () => {
      const tx = employeesRepo.manager.getTransactionManager();
      const employee = makeEntity(EmployeeEntity, {
        person: makeEntity(PersonEntity, {}),
        position: undefined,
        organization: { id: randomUUID(), topManager: null } as any,
      });
      tx.findOne
        .mockResolvedValueOnce(makeEntity(SystemTemplatesSettingsEntity, { fileId: randomUUID() }))
        .mockResolvedValueOnce(employee)
        .mockResolvedValueOnce(null); // topManager not found
      (service as any).filesService.getFileById.mockResolvedValue({
        filename: 'template.docx',
        body: { transformToByteArray: jest.fn().mockResolvedValue(new Uint8Array()) },
      });

      await expect(service.makeNqesIssueApplication(spaceId, dto)).rejects.toThrow(
        new BadRequestException('У организации нет лица, действующего без доверенности'),
      );
    });

    it('Должен выбросить BadRequestException, если шаблон не удалось сформировать', async () => {
      const tx = employeesRepo.manager.getTransactionManager();
      const topManager = makeEntity(PersonEntity, {
        firstName: 'Петр',
        lastName: 'Петров',
        patronymic: null,
      });
      const employee = makeEntity(EmployeeEntity, {
        person: makeEntity(PersonEntity, {
          firstName: 'Иван',
          lastName: 'Иванов',
          patronymic: null,
        }),
        position: undefined,
        organization: { id: randomUUID(), topManager, name: 'ООО Тест' } as any,
      });
      const topManagerEmployee = makeEntity(EmployeeEntity, { position: undefined });
      tx.findOne
        .mockResolvedValueOnce(makeEntity(SystemTemplatesSettingsEntity, { fileId: randomUUID() }))
        .mockResolvedValueOnce(employee)
        .mockResolvedValueOnce(topManagerEmployee);
      (service as any).filesService.getFileById.mockResolvedValue({
        filename: 'template.docx',
        body: { transformToByteArray: jest.fn().mockResolvedValue(new Uint8Array()) },
      });
      (service as any).templaterService.fill.mockResolvedValue({ result: null });

      await expect(service.makeNqesIssueApplication(spaceId, dto)).rejects.toThrow(
        new BadRequestException('Произошла ошибка при формировании документа'),
      );
    });
  });
});

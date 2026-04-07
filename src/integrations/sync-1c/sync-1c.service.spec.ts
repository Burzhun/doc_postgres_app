import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { EntityManager, In, IsNull } from 'typeorm';

import { AstralEventsService } from '../../astral-platform/astral-events.service';
import { DepartmentEntity } from '../../domains/departments/entities/department.entity';
import { DocumentTypeEntity } from '../../domains/documents-types/entities/document-type.entity';
import { EmployeeEntity } from '../../domains/employees/entities/employee.entity';
import { MintrudDocumentTypeEntity } from '../../domains/mintrud-documents-types/entities/mintrud-document-type.entity';
import { OrganizationEntity } from '../../domains/organizations/entities/organization.entity';
import { PersonEntity } from '../../domains/people/entities/person.entity';
import { PositionEntity } from '../../domains/positions/entities/position.entity';
import { RouteTemplateEntity } from '../../domains/routes-templates/entities/route-template.entity';
import { SpaceEntity } from '../../domains/spaces/entities/space.entity';
import { FileEntity } from '../../files/entities/file.entity';
import { FilesService } from '../../files/files.service';
import { makeEntity } from '../../shared/tests/make-entity';
import {
  createMockEntityManager,
  MockedRepository,
  mockRepository,
} from '../../shared/tests/mock-repository';

import { Sync1cDocumentsTypesListItem } from './dto/sync-documents-types.dto';
import { IntegrationEntity, IntegrationType } from './entities/integration.entity';
import { Sync1cEventEntity } from './entities/sync-1c-event.entity';
import { Sync1cService } from './sync-1c.service';

describe('[Sync1cService]: сервис синхронизации с 1С', () => {
  let service: Sync1cService;
  let em: jest.Mocked<EntityManager>;
  let filesService: jest.Mocked<FilesService>;
  let astralEventsService: jest.Mocked<AstralEventsService>;

  beforeEach(async () => {
    em = createMockEntityManager();
    filesService = { uploadFileAsBuffer: jest.fn() } as any;
    astralEventsService = { publishEvent: jest.fn() } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        Sync1cService,
        { provide: EntityManager, useValue: em },
        { provide: FilesService, useValue: filesService },
        { provide: AstralEventsService, useValue: astralEventsService },
      ],
    }).compile();

    service = module.get(Sync1cService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('[generateApiKey]: генерация API-ключа', () => {
    const spaceId = randomUUID();

    it('Должен выбросить NotFoundException, если пространство не найдено', async () => {
      em.findOne.mockResolvedValue(null);

      await expect(service.generateApiKey(spaceId)).rejects.toThrow(
        new NotFoundException('Не найдено пространство с указанным id: ' + spaceId),
      );
    });

    it('Должен создать новую интеграцию, если её нет, и вернуть ключ', async () => {
      const space = makeEntity(SpaceEntity, { id: spaceId, integration: null });
      const newIntegration = makeEntity(IntegrationEntity, {
        spaceId,
        type: IntegrationType.Sync1C,
        apiKey: null,
      });
      em.findOne.mockResolvedValue(space);
      (em.create as jest.Mock).mockReturnValue(newIntegration);
      em.save.mockResolvedValue({ ...newIntegration, apiKey: 'new-key' });

      const result = await service.generateApiKey(spaceId);

      expect(em.create).toHaveBeenCalledWith(
        IntegrationEntity,
        expect.objectContaining({ spaceId, type: IntegrationType.Sync1C }),
      );
      expect(em.save).toHaveBeenCalledTimes(1);
      expect(typeof result).toBe('string');
    });

    it('Должен обновить apiKey существующей интеграции и вернуть ключ', async () => {
      const existingIntegration = makeEntity(IntegrationEntity, {
        spaceId,
        apiKey: 'old-key',
      });
      const space = makeEntity(SpaceEntity, { id: spaceId, integration: existingIntegration });
      em.findOne.mockResolvedValue(space);
      em.save.mockResolvedValue(existingIntegration);

      const result = await service.generateApiKey(spaceId);

      expect(em.create).not.toHaveBeenCalled();
      expect(em.save).toHaveBeenCalledTimes(1);
      expect(typeof result).toBe('string');
    });
  });

  describe('[syncPositions]: синхронизация должностей', () => {
    const spaceId = randomUUID();

    it('Должен создать новые должности и вернуть created count', async () => {
      const items = [
        { id: 'ext-1', name: 'Директор' },
        { id: 'ext-2', name: 'Менеджер' },
      ];
      em.find.mockResolvedValue([]);
      const newPos1 = makeEntity(PositionEntity, { externalId: 'ext-1', name: items[0].name });
      const newPos2 = makeEntity(PositionEntity, { externalId: 'ext-2', name: items[1].name });
      (em.create as jest.Mock).mockReturnValueOnce(newPos1).mockReturnValueOnce(newPos2);
      em.save.mockResolvedValue([]);

      const result = await service.syncPositions(spaceId, items);

      expect(em.save).toHaveBeenCalledWith([newPos1, newPos2]);
      expect(result).toEqual({ created: 2, updated: 0 });
    });

    it('Должен обновить существующие должности и вернуть updated count', async () => {
      const items = [{ id: 'ext-1', name: 'Новое название' }];
      const existing = makeEntity(PositionEntity, { externalId: 'ext-1', name: 'Старое название' });
      em.find.mockResolvedValue([existing]);
      em.save.mockResolvedValue([]);

      const result = await service.syncPositions(spaceId, items);

      expect(existing.name).toBe('Новое название');
      expect(em.save).toHaveBeenCalledWith([existing]);
      expect(result).toEqual({ created: 0, updated: 1 });
    });

    it('Должен создать и обновить должности одновременно', async () => {
      const items = [
        { id: 'ext-existing', name: 'Обновлённое' },
        { id: 'ext-new', name: 'Новое' },
      ];
      const existing = makeEntity(PositionEntity, { externalId: 'ext-existing', name: 'Старое' });
      const newPos = makeEntity(PositionEntity, { externalId: 'ext-new' });
      em.find.mockResolvedValue([existing]);
      (em.create as jest.Mock).mockReturnValue(newPos);
      em.save.mockResolvedValue([]);

      const result = await service.syncPositions(spaceId, items);

      expect(result).toEqual({ created: 1, updated: 1 });
    });
  });

  describe('[syncDepartments]: синхронизация отделов', () => {
    const spaceId = randomUUID();

    let orgRepo: MockedRepository<OrganizationEntity>;
    let deptRepo: MockedRepository<DepartmentEntity>;

    const makeItem = (overrides = {}) =>
      ({
        id: randomUUID(),
        name: 'Отдел',
        organizationId: 'ext-org-1',
        parentId: null,
        closed: false,
        ...overrides,
      }) as any;

    beforeEach(() => {
      orgRepo = mockRepository<OrganizationEntity>();
      deptRepo = mockRepository<DepartmentEntity>();
      (em as any).getRepository = jest.fn().mockImplementation((entity: unknown) => {
        if (entity === OrganizationEntity) return orgRepo;
        if (entity === DepartmentEntity) return deptRepo;
      });
    });

    it('Должен выбросить BadRequestException, если организации не найдены', async () => {
      orgRepo.find.mockResolvedValue([]);

      await expect(service.syncDepartments(spaceId, [makeItem()])).rejects.toThrow(
        new BadRequestException('Не найдены организации с id: ext-org-1'),
      );
    });

    it('Должен выбросить BadRequestException, если внешние родительские отделы не найдены', async () => {
      const org = makeEntity(OrganizationEntity, { id: randomUUID(), externalId: 'ext-org-1' });
      orgRepo.find.mockResolvedValue([org]);
      deptRepo.find
        .mockResolvedValueOnce([]) // external parents — not found
        .mockResolvedValueOnce([]); // existing depts

      const item = makeItem({ id: 'ext-dept-1', name: 'Дочерний', parentId: 'ext-parent-outside' });

      await expect(service.syncDepartments(spaceId, [item])).rejects.toThrow(
        new BadRequestException('Не найдены родительские отделы: Дочерний (ext-parent-outside)'),
      );
    });

    it('Должен выбросить BadRequestException при обнаружении цикла в иерархии', async () => {
      const org = makeEntity(OrganizationEntity, { id: randomUUID(), externalId: 'ext-org-1' });
      orgRepo.find.mockResolvedValue([org]);
      deptRepo.find.mockResolvedValue([]); // no existing depts, parents are in-batch → no external lookup

      const items = [makeItem({ id: 'A', parentId: 'B' }), makeItem({ id: 'B', parentId: 'A' })];

      await expect(service.syncDepartments(spaceId, items)).rejects.toThrow(
        new BadRequestException('Обнаружен цикл в иерархии отделов'),
      );
    });

    it('Должен создать новый отдел и вернуть { created: 1, updated: 0 }', async () => {
      const orgId = randomUUID();
      const org = makeEntity(OrganizationEntity, { id: orgId, externalId: 'ext-org-1' });
      orgRepo.find.mockResolvedValue([org]);
      deptRepo.find.mockResolvedValue([]); // no existing depts
      const newDept = makeEntity(DepartmentEntity, { externalId: 'ext-dept-1' });
      (deptRepo.create as jest.Mock).mockReturnValue(newDept);
      deptRepo.save.mockResolvedValue([newDept] as any);

      const result = await service.syncDepartments(spaceId, [makeItem({ id: 'ext-dept-1' })]);

      expect(deptRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ externalId: 'ext-dept-1', organizationId: orgId }),
      );
      expect(deptRepo.save).toHaveBeenCalledWith([newDept]);
      expect(result).toEqual({ created: 1, updated: 0 });
    });

    it('Должен обновить существующий отдел и вернуть { created: 0, updated: 1 }', async () => {
      const orgId = randomUUID();
      const org = makeEntity(OrganizationEntity, { id: orgId, externalId: 'ext-org-1' });
      orgRepo.find.mockResolvedValue([org]);
      const existing = makeEntity(DepartmentEntity, {
        externalId: 'ext-dept-1',
        name: 'Старое название',
        closed: false,
      });
      deptRepo.find.mockResolvedValue([existing]);
      deptRepo.save.mockResolvedValue([existing] as any);

      const result = await service.syncDepartments(spaceId, [
        makeItem({ id: 'ext-dept-1', name: 'Новое название', closed: true }),
      ]);

      expect(existing.name).toBe('Новое название');
      expect(existing.closed).toBe(true);
      expect(existing.organizationId).toBe(orgId);
      expect(deptRepo.save).toHaveBeenCalledWith([existing]);
      expect(result).toEqual({ created: 0, updated: 1 });
    });
  });

  describe('[syncOrganizations]: синхронизация организаций', () => {
    const spaceId = randomUUID();

    it('Должен выбросить BadRequestException, если интеграция не найдена', async () => {
      em.findOneBy.mockResolvedValue(null);

      await expect(
        service.syncOrganizations(spaceId, [{ id: 'ext-1', name: 'Org' } as any]),
      ).rejects.toThrow(new BadRequestException('Интеграция не найдена в пространстве ' + spaceId));
    });

    it('Должен вернуть нули, если список пустой', async () => {
      const integration = makeEntity(IntegrationEntity, { spaceId });
      em.findOneBy.mockResolvedValue(integration);

      const result = await service.syncOrganizations(spaceId, []);

      expect(result).toEqual({ created: 0, updated: 0 });
      expect(em.save).not.toHaveBeenCalled();
    });

    it('Должен выбросить BadRequestException при отсутствии родительских организаций', async () => {
      const integration = makeEntity(IntegrationEntity, { spaceId });
      em.findOneBy.mockResolvedValue(integration);

      const items = [{ id: 'ext-child', name: 'Дочерняя', parentId: 'ext-parent-missing' } as any];
      // existing orgs — empty (no parent found)
      em.find.mockResolvedValueOnce([]); // existing orgs by externalId
      em.find.mockResolvedValueOnce([]); // parent orgs lookup

      await expect(service.syncOrganizations(spaceId, items)).rejects.toThrow(BadRequestException);
    });

    it('Должен выбросить BadRequestException при обнаружении цикла в иерархии', async () => {
      const integration = makeEntity(IntegrationEntity, { spaceId });
      em.findOneBy.mockResolvedValue(integration);

      // A -> B -> A (cycle)
      const items = [
        { id: 'A', name: 'OrgA', parentId: 'B' },
        { id: 'B', name: 'OrgB', parentId: 'A' },
      ] as any;
      em.find.mockResolvedValueOnce([]); // existing orgs
      // no external parent ids (all in batch), so no additional lookup

      await expect(async () => {
        await service.syncOrganizations(spaceId, items);
      }).rejects.toThrow('Обнаружен цикл в иерархии организаций');
    });
  });

  describe('[updateOrganizationIntegration]: управление активацией интеграции', () => {
    const spaceId = randomUUID();

    it('Должен выбросить BadRequestException, если интеграция не найдена', async () => {
      em.findOneBy.mockResolvedValue(null);

      await expect(
        service.updateOrganizationIntegration(spaceId, { activate: [], deactivate: [] }),
      ).rejects.toThrow(new BadRequestException('Интеграция не найдена в пространстве ' + spaceId));
    });

    it('Должен вызвать update для активации и деактивации организаций', async () => {
      const integration = makeEntity(IntegrationEntity, { spaceId });
      em.findOneBy.mockResolvedValue(integration);
      (em.update as jest.Mock).mockResolvedValue({ affected: 1 } as any);

      await service.updateOrganizationIntegration(spaceId, {
        activate: ['ext-1'],
        deactivate: ['ext-2'],
      });

      expect(em.update).toHaveBeenCalledWith(
        OrganizationEntity,
        { externalId: In(['ext-1']), spaceId },
        { integrationId: integration.id },
      );
      expect(em.update).toHaveBeenCalledWith(
        OrganizationEntity,
        { externalId: In(['ext-2']), spaceId },
        { integrationId: null },
      );
    });
  });

  describe('[syncEmployees]: синхронизация сотрудников', () => {
    const spaceId = randomUUID();

    const makeItem = () => ({
      id: 'ext-emp-1',
      organizationId: 'ext-org-1',
      departmentId: 'ext-dept-1',
      positionId: 'ext-pos-1',
      personId: 'ext-person-1',
      dismissedDate: null,
      employmentDate: null,
    });

    it('Должен выбросить BadRequestException, если организации не найдены', async () => {
      em.find.mockResolvedValueOnce([]); // organizations not found
      const item = makeItem();

      await expect(service.syncEmployees(spaceId, [item as any])).rejects.toThrow(
        new BadRequestException(`Организации с id: ${item.organizationId} не найдены`),
      );
    });

    it('Должен выбросить BadRequestException, если отделы не найдены', async () => {
      const org = makeEntity(OrganizationEntity, { externalId: 'ext-org-1' });
      em.find
        .mockResolvedValueOnce([org]) // organizations
        .mockResolvedValueOnce([]); // departments not found
      const item = makeItem();

      await expect(service.syncEmployees(spaceId, [item])).rejects.toThrow(
        new BadRequestException(`Отделы с id: ${item.departmentId} не найдены`),
      );
    });

    it('Должен выбросить BadRequestException, если должности не найдены', async () => {
      const org = makeEntity(OrganizationEntity, { externalId: 'ext-org-1' });
      const dept = makeEntity(DepartmentEntity, { externalId: 'ext-dept-1' });
      em.find.mockResolvedValueOnce([org]).mockResolvedValueOnce([dept]).mockResolvedValueOnce([]); // positions not found

      const item = makeItem();
      await expect(service.syncEmployees(spaceId, [item])).rejects.toThrow(
        new BadRequestException(`Должности с id: ${item.positionId} не найдены`),
      );
    });

    it('Должен выбросить BadRequestException, если физ. лица не найдены', async () => {
      const org = makeEntity(OrganizationEntity, { externalId: 'ext-org-1' });
      const dept = makeEntity(DepartmentEntity, { externalId: 'ext-dept-1' });
      const pos = makeEntity(PositionEntity, { externalId: 'ext-pos-1' });
      em.find
        .mockResolvedValueOnce([org])
        .mockResolvedValueOnce([dept])
        .mockResolvedValueOnce([pos])
        .mockResolvedValueOnce([]); // persons not found
      const item = makeItem();

      await expect(service.syncEmployees(spaceId, [item])).rejects.toThrow(
        new BadRequestException(`Физические лица с externalId: ${item.personId} не найдены`),
      );
    });

    it('Должен создать нового сотрудника и вернуть created: 1', async () => {
      const org = makeEntity(OrganizationEntity, { externalId: 'ext-org-1' });
      const dept = makeEntity(DepartmentEntity, { externalId: 'ext-dept-1' });
      const pos = makeEntity(PositionEntity, { externalId: 'ext-pos-1' });
      const person = makeEntity(PersonEntity, { externalId: 'ext-person-1' });
      em.find
        .mockResolvedValueOnce([org])
        .mockResolvedValueOnce([dept])
        .mockResolvedValueOnce([pos])
        .mockResolvedValueOnce([person])
        .mockResolvedValueOnce([]); // no existing employees
      em.save.mockResolvedValue([]);

      const result = await service.syncEmployees(spaceId, [makeItem() as any]);

      expect(em.save).toHaveBeenCalledWith(EmployeeEntity, expect.any(Array));
      expect(result).toEqual({ created: 1, updated: 0 });
    });
  });

  describe('[syncPeople]: синхронизация физ. лиц', () => {
    const spaceId = randomUUID();

    const makePersonItem = (overrides = {}) => ({
      id: 'ext-person-1',
      firstName: 'Иван',
      lastName: 'Иванов',
      patronymic: 'Иванович',
      phoneNumber: '+79991234567',
      email: 'ivan@example.com',
      passportSeries: '1234',
      passportNumber: '567890',
      inn: '123456789012',
      snils: '12345678901',
      birthDate: '1990-01-01',
      issueDate: '2010-01-01',
      issuer: 'УФМС',
      birthPlace: 'Москва',
      departmentCode: '770-001',
      gender: null,
      ...overrides,
    });

    it('Должен вернуть нули, если список пустой', async () => {
      const result = await service.syncPeople(spaceId, []);

      expect(em.find).not.toHaveBeenCalled();
      expect(result).toEqual({ created: 0, updated: 0 });
    });

    it('Должен создать новое физ. лицо и вернуть created: 1', async () => {
      em.find.mockResolvedValue([]); // no existing persons
      em.save.mockResolvedValue([]);

      const result = await service.syncPeople(spaceId, [makePersonItem() as any]);

      expect(em.save).toHaveBeenCalledWith(PersonEntity, expect.any(Array));
      expect(result).toEqual({ created: 1, updated: 0 });
    });

    it('Должен обновить существующее физ. лицо и вернуть updated: 1', async () => {
      const existing = makeEntity(PersonEntity, {
        externalId: 'ext-person-1',
        firstName: 'Старое',
        email: 'old@example.com',
        phoneNumber: null,
        nqesAbonentId: null,
        nqesCertificates: [],
      });
      em.find.mockResolvedValue([existing]);
      em.save.mockResolvedValue([]);

      const result = await service.syncPeople(spaceId, [makePersonItem() as any]);

      expect(existing.firstName).toBe('Иван');
      expect(em.save).toHaveBeenCalledWith(PersonEntity, [existing]);
      expect(result).toEqual({ created: 0, updated: 1 });
    });

    it('Должен обновить существующее физ. лицо если совпадает инн и снилс', async () => {
      const existing = makeEntity(PersonEntity, {
        firstName: 'Старое',
        email: 'old@example.com',
        phoneNumber: null,
        nqesAbonentId: null,
        nqesCertificates: [],
        inn: 'inn1',
        snils: 'snils',
      });
      const newPerson = makeEntity(PersonEntity, {
        id: 'id2',
        externalId: 'ext-person-2',
        firstName: 'Новое',
        email: 'new@example.com',
        phoneNumber: null,
        nqesAbonentId: null,
        nqesCertificates: [],
        inn: 'inn2',
        snils: 'snils2',
      });
      em.find.mockResolvedValueOnce([]);
      em.find.mockResolvedValueOnce([existing]);
      em.save.mockResolvedValue([]);

      const result = await service.syncPeople(spaceId, [
        makePersonItem({ inn: 'inn1', snils: 'snils' }) as any,
        newPerson,
      ]);

      expect(existing.firstName).toBe('Иван');
      expect(em.save).toHaveBeenNthCalledWith(1, PersonEntity, [
        expect.objectContaining({
          externalId: 'id2',
          firstName: 'Новое',
          email: 'new@example.com',
          phoneNumber: null,
          inn: 'inn2',
          snils: 'snils2',
        }),
      ]);
      expect(em.save).toHaveBeenNthCalledWith(2, PersonEntity, [existing]);
      expect(result).toEqual({ created: 1, updated: 1 });
    });
  });

  describe('[confirmEvents]: подтверждение событий', () => {
    const spaceId = randomUUID();

    it('Должен вернуть 0 без запроса к БД, если список eventIds пустой', async () => {
      const result = await service.confirmEvents(spaceId, []);

      expect(em.update).not.toHaveBeenCalled();
      expect(result).toBe(0);
    });

    it('Должен обновить confirmedAt и вернуть количество затронутых строк', async () => {
      const eventIds = [randomUUID(), randomUUID()];
      (em.update as jest.Mock).mockResolvedValue({ affected: 2 } as any);

      const result = await service.confirmEvents(spaceId, eventIds);

      expect(em.update).toHaveBeenCalledWith(
        Sync1cEventEntity,
        { id: In(eventIds), spaceId, confirmedAt: IsNull() },
        expect.objectContaining({ confirmedAt: expect.any(Date) }),
      );
      expect(result).toBe(2);
    });
  });

  describe('[uploadBase64File]: загрузка файла из base64', () => {
    it('Должен декодировать base64 и передать в filesService', async () => {
      const base64 = Buffer.from('test content').toString('base64');
      const filename = 'document.pdf';
      const savedFile = makeEntity(FileEntity, { id: randomUUID() } as any);
      filesService.uploadFileAsBuffer.mockResolvedValue(savedFile as any);

      const result = await service.uploadBase64File(base64, filename);

      expect(filesService.uploadFileAsBuffer).toHaveBeenCalledWith(
        Buffer.from(base64, 'base64'),
        filename,
        'application/pdf',
        em,
      );
      expect(result).toBe(savedFile);
    });
  });

  describe('[syncDocumentsTypes]: синхронизация видов документов', () => {
    const spaceId = randomUUID();

    const makeMintrudType = (overrides: Partial<MintrudDocumentTypeEntity> = {}) =>
      makeEntity(MintrudDocumentTypeEntity, {
        signingByEmployeeSesEnabled: false,
        substitutorCreationHintEnabled: false,
        ...overrides,
      });

    const makeItem = (
      overrides: Partial<Sync1cDocumentsTypesListItem> = {},
    ): Sync1cDocumentsTypesListItem => ({
      id: randomUUID(),
      externalId: null,
      name: 'Тип документа',
      visible: true,
      mintrudCodeId: randomUUID(),
      defaultRouteTemplateId: null,
      ...overrides,
    });

    it('Должен выбросить BadRequestException, если коды минтруда не найдены', async () => {
      const item = makeItem();
      em.find.mockResolvedValueOnce([]); // mintrud types not found

      await expect(service.syncDocumentsTypes(spaceId, [item])).rejects.toThrow(
        new BadRequestException(`Коды минтруда с id: ${item.mintrudCodeId} не найдены`),
      );
    });

    it('Должен выбросить BadRequestException, если несколько кодов минтруда не найдены', async () => {
      const item1 = makeItem();
      const item2 = makeItem();
      const mintrudType1 = makeMintrudType({ id: item1.mintrudCodeId });
      em.find.mockResolvedValueOnce([mintrudType1]); // only one of two found

      await expect(service.syncDocumentsTypes(spaceId, [item1, item2])).rejects.toThrow(
        new BadRequestException(`Коды минтруда с id: ${item2.mintrudCodeId} не найдены`),
      );
    });

    it('Должен выбросить BadRequestException, если маршруты по умолчанию не найдены', async () => {
      const routeTemplateId = randomUUID();
      const item = makeItem({ defaultRouteTemplateId: routeTemplateId });
      const mintrudType = makeMintrudType({ id: item.mintrudCodeId });

      em.find
        .mockResolvedValueOnce([mintrudType]) // mintrud types found
        .mockResolvedValueOnce([]); // route templates not found

      await expect(service.syncDocumentsTypes(spaceId, [item])).rejects.toThrow(
        new BadRequestException(`Маршруты с id: ${routeTemplateId} не найдены`),
      );
    });

    it('Должен выбросить BadRequestException, если вид документа не найден в БД', async () => {
      const item = makeItem();
      const mintrudType = makeMintrudType({ id: item.mintrudCodeId });

      em.find
        .mockResolvedValueOnce([mintrudType])
        .mockResolvedValueOnce([]) // route templates
        .mockResolvedValueOnce([]); // document type not in DB

      await expect(service.syncDocumentsTypes(spaceId, [item])).rejects.toThrow(
        new BadRequestException(`Типы документов не найдены: ${item.name} (${item.id})`),
      );
    });

    it('Должен выбросить BadRequestException, если часть видов документов не найдена в БД', async () => {
      const mintrudCodeId = randomUUID();
      const mintrudType = makeMintrudType({ id: mintrudCodeId });
      const existingItem = makeItem({ mintrudCodeId });
      const missingItem = makeItem({ mintrudCodeId });
      const existingDoc = makeEntity(DocumentTypeEntity, { externalId: existingItem.id, spaceId });

      em.find
        .mockResolvedValueOnce([mintrudType])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([existingDoc]); // only existingItem found, missingItem not found

      await expect(
        service.syncDocumentsTypes(spaceId, [existingItem, missingItem]),
      ).rejects.toThrow(
        new BadRequestException(
          `Типы документов не найдены: ${missingItem.name} (${missingItem.id})`,
        ),
      );
    });

    it('Должен обновить существующий вид документа и вернуть { created: 0, updated: 1 }', async () => {
      const item = makeItem({ name: 'Новое название', visible: false });
      const mintrudType = makeMintrudType({ id: item.mintrudCodeId });
      const existingDoc = makeEntity(DocumentTypeEntity, { externalId: item.id, spaceId });

      em.find
        .mockResolvedValueOnce([mintrudType])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([existingDoc]);
      em.save.mockResolvedValue([]);

      const result = await service.syncDocumentsTypes(spaceId, [item]);

      expect(em.save).toHaveBeenCalledWith(DocumentTypeEntity, [
        expect.objectContaining({
          name: 'Новое название',
          visible: false,
          mintrudDocumentTypeId: mintrudType.id,
          signingByEmployeeSesEnabled: mintrudType.signingByEmployeeSesEnabled,
          substitutorCreationHintEnabled: mintrudType.substitutorCreationHintEnabled,
          defaultRouteTemplateId: null,
        }),
      ]);
      expect(result).toEqual({ created: 0, updated: 1 });
    });

    it('Должен обновить несколько видов документов и вернуть корректный updated count', async () => {
      const mintrudCodeId = randomUUID();
      const mintrudType = makeMintrudType({ id: mintrudCodeId });
      const item1 = makeItem({ mintrudCodeId, name: 'Документ 1' });
      const item2 = makeItem({ mintrudCodeId, name: 'Документ 2' });
      const doc1 = makeEntity(DocumentTypeEntity, { externalId: item1.id, spaceId });
      const doc2 = makeEntity(DocumentTypeEntity, { externalId: item2.id, spaceId });

      em.find
        .mockResolvedValueOnce([mintrudType])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([doc1, doc2]);
      em.save.mockResolvedValue([]);

      const result = await service.syncDocumentsTypes(spaceId, [item1, item2]);

      expect(em.save).toHaveBeenCalledWith(
        DocumentTypeEntity,
        expect.arrayContaining([
          expect.objectContaining({ name: 'Документ 1' }),
          expect.objectContaining({ name: 'Документ 2' }),
        ]),
      );
      expect(result).toEqual({ created: 0, updated: 2 });
    });

    it('Должен обновить вид документа без маршрута по умолчанию (defaultRouteTemplateId = null)', async () => {
      const item = makeItem({ defaultRouteTemplateId: null });
      const mintrudType = makeMintrudType({ id: item.mintrudCodeId });
      const existingDoc = makeEntity(DocumentTypeEntity, { externalId: item.id, spaceId });

      em.find
        .mockResolvedValueOnce([mintrudType])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([existingDoc]);
      em.save.mockResolvedValue([]);

      const result = await service.syncDocumentsTypes(spaceId, [item]);

      expect(em.save).toHaveBeenCalledWith(DocumentTypeEntity, [
        expect.objectContaining({ defaultRouteTemplateId: null }),
      ]);
      expect(result).toEqual({ created: 0, updated: 1 });
    });

    it('Должен создать новый вид документа (id=null) через createQueryBuilder.insert', async () => {
      const item = makeItem({ id: null as any });
      const mintrudType = makeMintrudType({ id: item.mintrudCodeId });

      const qbMock = {
        insert: jest.fn().mockReturnThis(),
        into: jest.fn().mockReturnThis(),
        values: jest.fn().mockReturnThis(),
        execute: jest.fn().mockResolvedValue({ identifiers: [{ id: randomUUID() }] }),
      };
      em.createQueryBuilder = jest.fn();
      (em.createQueryBuilder as jest.Mock).mockReturnValue(qbMock);

      em.find
        .mockResolvedValueOnce([mintrudType]) // mintrud types
        .mockResolvedValueOnce([]) // route templates
        .mockResolvedValueOnce([]); // existing doc types (none with null id)

      const result = await service.syncDocumentsTypes(spaceId, [item]);

      expect(qbMock.into).toHaveBeenCalledWith(DocumentTypeEntity);
      expect(qbMock.values).toHaveBeenCalledWith([
        expect.objectContaining({
          name: item.name,
          visible: item.visible,
          mintrudDocumentTypeId: mintrudType.id,
          externalId: null,
          spaceId,
        }),
      ]);
      expect(result).toEqual({ created: 1, updated: 0 });
    });

    it('Должен обновить defaultRouteTemplateId вида документа', async () => {
      const routeTemplateId = randomUUID();
      const item = makeItem({ defaultRouteTemplateId: routeTemplateId });
      const mintrudType = makeMintrudType({ id: item.mintrudCodeId });
      const routeTemplate = makeEntity(RouteTemplateEntity, { id: routeTemplateId });
      const existingDoc = makeEntity(DocumentTypeEntity, { externalId: item.id, spaceId });

      em.find
        .mockResolvedValueOnce([mintrudType])
        .mockResolvedValueOnce([routeTemplate])
        .mockResolvedValueOnce([existingDoc]);
      em.save.mockResolvedValue([]);

      const result = await service.syncDocumentsTypes(spaceId, [item]);

      expect(em.save).toHaveBeenCalledWith(DocumentTypeEntity, [
        expect.objectContaining({ defaultRouteTemplateId: routeTemplateId }),
      ]);
      expect(result).toEqual({ created: 0, updated: 1 });
    });
  });
});

import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { SelectQueryBuilder } from 'typeorm';

import { makeEntity } from '../../shared/tests/make-entity';
import { MockedRepository, mockRepository } from '../../shared/tests/mock-repository';
import { DepartmentEntity } from '../departments/entities/department.entity';
import { DocumentEntity, DocumentStatus } from '../documents/entities/document.entity';
import { EmployeeEntity } from '../employees/entities/employee.entity';
import { OrganizationEntity } from '../organizations/entities/organization.entity';
import { PositionEntity } from '../positions/entities/position.entity';
import { UserEntity } from '../users/entities/user.entity';

import { DocsFolderEntity } from './entities/docs-folder.entity';
import { DocsFolderService } from './docs-folder.service';

const makeDoc = (status = DocumentStatus.COMPLETED) =>
  makeEntity(DocumentEntity, { id: randomUUID(), status });

const makeOrg = (spaceId: string) => makeEntity(OrganizationEntity, { id: randomUUID(), spaceId });

const makeDept = () => makeEntity(DepartmentEntity, { id: randomUUID() });
const makePos = () => makeEntity(PositionEntity, { id: randomUUID() });

const makeEmployee = (overrides: Partial<EmployeeEntity> = {}) =>
  makeEntity(EmployeeEntity, {
    organizationId: randomUUID(),
    departmentId: randomUUID(),
    positionId: randomUUID(),
    ...overrides,
  }) as EmployeeEntity;

describe('[DocsFolderService]: Папки ознакомления с документами', () => {
  let service: DocsFolderService;
  let repo: MockedRepository<DocsFolderEntity>;

  const spaceId = randomUUID();

  beforeEach(async () => {
    repo = mockRepository<DocsFolderEntity>();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DocsFolderService,
        { provide: getRepositoryToken(DocsFolderEntity), useValue: repo },
      ],
    }).compile();

    service = module.get<DocsFolderService>(DocsFolderService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  // --- Позитивные тесты ---

  describe('5.1.1: Создание папки - должен создать папку с документами и условиями', () => {
    it('должен создать папку и вернуть сохранённую сущность', async () => {
      const org = makeOrg(spaceId);
      const doc1 = makeDoc(DocumentStatus.COMPLETED);
      const doc2 = makeDoc(DocumentStatus.COMPLETED);
      const dept = makeDept();
      const pos = makePos();

      repo.manager.findOneBy.mockResolvedValue(org);
      repo.manager.findBy
        .mockResolvedValueOnce([doc1, doc2]) // documents
        .mockResolvedValueOnce([dept]) // departments
        .mockResolvedValueOnce([pos]); // positions

      const savedId = randomUUID();
      repo.save.mockResolvedValue({ id: savedId } as DocsFolderEntity);

      const savedFolder = makeEntity(DocsFolderEntity, {
        id: savedId,
        name: 'Папка 1',
        organizationId: org.id,
        documents: [doc1, doc2],
        departments: [dept],
        positions: [pos],
      });
      repo.findOne.mockResolvedValue(savedFolder);

      const result = await service.create(spaceId, {
        name: 'Папка 1',
        organizationId: org.id,
        documentIds: [doc1.id, doc2.id],
        departmentIds: [dept.id],
        positionIds: [pos.id],
      });

      expect(repo.save).toHaveBeenCalledTimes(1);
      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Папка 1',
          organizationId: org.id,
          documents: [doc1, doc2],
          departments: [dept],
          positions: [pos],
        }),
      );
      expect(result).toBe(savedFolder);
    });
  });

  describe('5.1.5: Документ в нескольких папках - должен корректно отображаться в каждой', () => {
    it('один документ можно добавить в несколько папок', async () => {
      const org = makeOrg(spaceId);
      const doc = makeDoc(DocumentStatus.COMPLETED);

      repo.manager.findOneBy.mockResolvedValue(org);
      repo.manager.findBy
        .mockResolvedValueOnce([doc]) // documents for call 1
        .mockResolvedValueOnce([doc]); // documents for call 2

      const folder1 = makeEntity(DocsFolderEntity, { documents: [doc] });
      const folder2 = makeEntity(DocsFolderEntity, { documents: [doc] });

      repo.save
        .mockResolvedValueOnce({ id: folder1.id } as DocsFolderEntity)
        .mockResolvedValueOnce({ id: folder2.id } as DocsFolderEntity);
      repo.findOne.mockResolvedValueOnce(folder1).mockResolvedValueOnce(folder2);

      const result1 = await service.create(spaceId, {
        name: 'Папка 1',
        organizationId: org.id,
        documentIds: [doc.id],
      });
      const result2 = await service.create(spaceId, {
        name: 'Папка 2',
        organizationId: org.id,
        documentIds: [doc.id],
      });

      expect(result1.documents).toContain(doc);
      expect(result2.documents).toContain(doc);
    });
  });

  // --- Негативные тесты ---

  describe('5.2.1: Добавление документа без статуса DONE - должен выбросить исключение', () => {
    it('выбрасывает BadRequestException при статусе != COMPLETED', async () => {
      const org = makeOrg(spaceId);
      const nonDoneDoc = makeDoc(DocumentStatus.IN_PROCESS);

      repo.manager.findOneBy.mockResolvedValue(org);
      repo.manager.findBy.mockResolvedValue([nonDoneDoc]);

      await expect(
        service.create(spaceId, {
          name: 'Папка',
          organizationId: org.id,
          documentIds: [nonDoneDoc.id],
        }),
      ).rejects.toThrow(BadRequestException);

      expect(repo.save).not.toHaveBeenCalled();
    });
  });

  describe('5.2.2: Создание папки без организации - должен выбросить исключение', () => {
    it('выбрасывает NotFoundException когда организация не найдена', async () => {
      repo.manager.findOneBy.mockResolvedValue(null);

      await expect(
        service.create(spaceId, {
          name: 'Папка',
          organizationId: randomUUID(),
          documentIds: [randomUUID()],
        }),
      ).rejects.toThrow(NotFoundException);

      expect(repo.save).not.toHaveBeenCalled();
    });
  });

  describe('5.2.3: Создание папки без документов - должен выбросить исключение', () => {
    it('выбрасывает NotFoundException когда переданный documentId не найден в БД', async () => {
      const org = makeOrg(spaceId);

      repo.manager.findOneBy.mockResolvedValue(org);
      repo.manager.findBy.mockResolvedValue([]);

      await expect(
        service.create(spaceId, {
          name: 'Папка',
          organizationId: org.id,
          documentIds: [randomUUID()],
        }),
      ).rejects.toThrow(NotFoundException);

      expect(repo.save).not.toHaveBeenCalled();
    });

    it('сообщение об ошибке содержит id ненайденных документов', async () => {
      const org = makeOrg(spaceId);
      const foundDoc = makeDoc();
      const missingId1 = randomUUID();
      const missingId2 = randomUUID();

      repo.manager.findOneBy.mockResolvedValue(org);
      // Only one of three documents found
      repo.manager.findBy.mockResolvedValue([foundDoc]);

      const promise = service.create(spaceId, {
        name: 'Папка',
        organizationId: org.id,
        documentIds: [foundDoc.id, missingId1, missingId2],
      });
      expect(promise).rejects.toBeInstanceOf(NotFoundException);
      const thrownError: any = await promise.catch((e) => e);

      expect(thrownError).toBeInstanceOf(NotFoundException);
      const { message } = thrownError!.getResponse() as { message: string };
      expect(message).toContain(missingId1);
      expect(message).toContain(missingId2);
      expect(message).not.toContain(foundDoc.id);
    });
  });

  describe('5.2.4: Дублирование документа в папке - должен выбросить исключение', () => {
    it('выбрасывает BadRequestException при дублирующихся documentIds', async () => {
      const docId = randomUUID();

      await expect(
        service.create(spaceId, {
          name: 'Папка',
          organizationId: randomUUID(),
          documentIds: [docId, docId],
        }),
      ).rejects.toThrow(BadRequestException);

      expect(repo.manager.findOneBy).not.toHaveBeenCalled();
      expect(repo.save).not.toHaveBeenCalled();
    });
  });

  // --- findById ---

  describe('findById', () => {
    it('возвращает папку с relations когда найдена', async () => {
      const folder = makeEntity(DocsFolderEntity, {
        documents: [],
        departments: [],
        positions: [],
      });
      repo.findOne.mockResolvedValue(folder);

      const result = await service.findById(folder.id);

      expect(result).toBe(folder);
      expect(repo.findOne).toHaveBeenCalledWith({
        where: { id: folder.id },
        relations: { documents: true, departments: true, positions: true, organization: true },
      });
    });

    it('выбрасывает NotFoundException когда папка не найдена', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(service.findById(randomUUID())).rejects.toThrow(NotFoundException);
    });
  });

  // --- update ---

  describe('update', () => {
    it('выбрасывает NotFoundException если папка не найдена', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(service.update(randomUUID(), spaceId, { name: 'Новое имя' })).rejects.toThrow(
        NotFoundException,
      );
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('выбрасывает NotFoundException если организация не найдена при смене organizationId', async () => {
      const folder = makeEntity(DocsFolderEntity, {
        spaceId,
        documents: [],
        departments: [],
        positions: [],
      });
      repo.findOne.mockResolvedValue(folder);
      repo.manager.findOneBy.mockResolvedValue(null);

      await expect(
        service.update(folder.id, spaceId, { organizationId: randomUUID() }),
      ).rejects.toThrow(NotFoundException);
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('выбрасывает BadRequestException при дублирующихся documentIds', async () => {
      const folder = makeEntity(DocsFolderEntity, {
        spaceId,
        documents: [],
        departments: [],
        positions: [],
      });
      repo.findOne.mockResolvedValue(folder);

      const docId = randomUUID();
      await expect(
        service.update(folder.id, spaceId, { documentIds: [docId, docId] }),
      ).rejects.toThrow(BadRequestException);
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('выбрасывает BadRequestException если обновляемый документ не завершён', async () => {
      const folder = makeEntity(DocsFolderEntity, {
        spaceId,
        documents: [],
        departments: [],
        positions: [],
      });
      const nonCompletedDoc = makeDoc(DocumentStatus.IN_PROCESS);
      repo.findOne.mockResolvedValue(folder);
      repo.manager.findBy.mockResolvedValue([nonCompletedDoc]);

      await expect(
        service.update(folder.id, spaceId, { documentIds: [nonCompletedDoc.id] }),
      ).rejects.toThrow(BadRequestException);
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('обновляет имя папки и возвращает обновлённую сущность', async () => {
      const folder = makeEntity(DocsFolderEntity, {
        spaceId,
        name: 'Старое имя',
        documents: [],
        departments: [],
        positions: [],
      });
      const updatedFolder = makeEntity(DocsFolderEntity, { ...folder, name: 'Новое имя' });
      // First findOne is in update(), second is in findById() at the end
      repo.findOne.mockResolvedValueOnce(folder).mockResolvedValueOnce(updatedFolder);

      const result = await service.update(folder.id, spaceId, { name: 'Новое имя' });

      expect(repo.save).toHaveBeenCalledWith(expect.objectContaining({ name: 'Новое имя' }));
      expect(result).toBe(updatedFolder);
    });

    it('обновляет description на null', async () => {
      const folder = makeEntity(DocsFolderEntity, {
        spaceId,
        description: 'Старое описание',
        documents: [],
        departments: [],
        positions: [],
      });
      repo.findOne.mockResolvedValueOnce(folder).mockResolvedValueOnce(folder);

      await service.update(folder.id, spaceId, { description: null });

      expect(repo.save).toHaveBeenCalledWith(expect.objectContaining({ description: null }));
    });

    it('обновляет документы в папке', async () => {
      const folder = makeEntity(DocsFolderEntity, {
        spaceId,
        documents: [],
        departments: [],
        positions: [],
      });
      const doc = makeDoc(DocumentStatus.COMPLETED);
      repo.findOne.mockResolvedValueOnce(folder).mockResolvedValueOnce(folder);
      repo.manager.findBy.mockResolvedValue([doc]);

      await service.update(folder.id, spaceId, { documentIds: [doc.id] });

      expect(repo.save).toHaveBeenCalledWith(expect.objectContaining({ documents: [doc] }));
    });

    it('обновляет organizationId при наличии организации', async () => {
      const newOrg = makeOrg(spaceId);
      const folder = makeEntity(DocsFolderEntity, {
        spaceId,
        documents: [],
        departments: [],
        positions: [],
      });
      repo.findOne.mockResolvedValueOnce(folder).mockResolvedValueOnce(folder);
      repo.manager.findOneBy.mockResolvedValue(newOrg);

      await service.update(folder.id, spaceId, { organizationId: newOrg.id });

      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({ organizationId: newOrg.id }),
      );
    });
  });

  // --- getList ---

  describe('getList', () => {
    it('возвращает список папок с relations в порядке убывания даты создания', async () => {
      const folders = [
        makeEntity(DocsFolderEntity, { spaceId }),
        makeEntity(DocsFolderEntity, { spaceId }),
      ];
      repo.find.mockResolvedValue(folders);

      const result = await service.getList(spaceId);

      expect(result).toBe(folders);
      expect(repo.find).toHaveBeenCalledWith({
        where: { spaceId },
        relations: { documents: true, departments: true, positions: true },
        order: { createdAt: 'DESC' },
      });
    });
  });

  // --- Тесты получения папок ---

  describe('getForEmployee', () => {
    const buildQb = (results: DocsFolderEntity[]) => {
      const qb = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        distinct: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(results),
        innerJoin: jest.fn().mockReturnThis(),
      } as unknown as SelectQueryBuilder<DocsFolderEntity>;
      return qb;
    };

    const buildEmployeeQb = (employees: EmployeeEntity[]) => ({
      innerJoin: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue(employees),
    });

    it('5.1.2: должен вернуть папку для сотрудника при совпадении организации (без доп. условий)', async () => {
      const orgId = randomUUID();
      const employee = makeEmployee({ organizationId: orgId });
      const user = makeEntity(UserEntity, { personId: randomUUID() });
      const folder = makeEntity(DocsFolderEntity, {
        organizationId: orgId,
        departments: [],
        positions: [],
        documents: [],
      });

      repo.manager.createQueryBuilder.mockReturnValue(buildEmployeeQb([employee]) as any);
      repo.createQueryBuilder.mockReturnValue(buildQb([folder]) as any);

      const result = await service.getForEmployee(spaceId, user);

      expect(result).toHaveLength(1);
      expect(result[0]).toBe(folder);
    });

    it('5.1.3: должен вернуть папку при совпадении отдела', async () => {
      const orgId = randomUUID();
      const deptId = randomUUID();
      const employee = makeEmployee({ organizationId: orgId, departmentId: deptId });
      const user = makeEntity(UserEntity, { personId: randomUUID() });
      const folder = makeEntity(DocsFolderEntity, {
        organizationId: orgId,
        departments: [makeEntity(DepartmentEntity, { id: deptId })],
        positions: [],
        documents: [],
      });

      repo.manager.createQueryBuilder.mockReturnValue(buildEmployeeQb([employee]) as any);
      repo.createQueryBuilder.mockReturnValue(buildQb([folder]) as any);

      const result = await service.getForEmployee(spaceId, user);

      expect(result).toHaveLength(1);
    });

    it('5.1.4: должен вернуть папку при совпадении должности', async () => {
      const orgId = randomUUID();
      const posId = randomUUID();
      const employee = makeEmployee({ organizationId: orgId, positionId: posId });
      const user = makeEntity(UserEntity, { personId: randomUUID() });
      const folder = makeEntity(DocsFolderEntity, {
        organizationId: orgId,
        departments: [],
        positions: [makeEntity(PositionEntity, { id: posId })],
        documents: [],
      });

      repo.manager.createQueryBuilder.mockReturnValue(buildEmployeeQb([employee]) as any);
      repo.createQueryBuilder.mockReturnValue(buildQb([folder]) as any);

      const result = await service.getForEmployee(spaceId, user);

      expect(result).toHaveLength(1);
    });

    it('5.2.5: сотрудник другой организации не должен получить папку', async () => {
      const orgB = randomUUID();
      const employee = makeEmployee({ organizationId: orgB });
      const user = makeEntity(UserEntity, { personId: randomUUID() });

      repo.manager.createQueryBuilder.mockReturnValue(buildEmployeeQb([employee]) as any);
      repo.createQueryBuilder.mockReturnValue(buildQb([]) as any);

      const result = await service.getForEmployee(spaceId, user);

      expect(result).toHaveLength(0);
    });

    it('5.3.1: сотрудник совпадает по организации, но не по отделу/должности - не должен получить папку', async () => {
      const orgId = randomUUID();
      const employee = makeEmployee({
        organizationId: orgId,
        departmentId: randomUUID(),
        positionId: randomUUID(),
      });
      const user = makeEntity(UserEntity, { personId: randomUUID() });

      repo.manager.createQueryBuilder.mockReturnValue(buildEmployeeQb([employee]) as any);
      // DB-level filter returns nothing (no match)
      repo.createQueryBuilder.mockReturnValue(buildQb([]) as any);

      const result = await service.getForEmployee(spaceId, user);

      expect(result).toHaveLength(0);
    });

    it('5.3.2: сотрудник совпадает по нескольким условиям - должен вернуть папку один раз', async () => {
      const orgId = randomUUID();
      const deptId = randomUUID();
      const posId = randomUUID();
      const employee = makeEmployee({
        organizationId: orgId,
        departmentId: deptId,
        positionId: posId,
      });
      const user = makeEntity(UserEntity, { personId: randomUUID() });
      const folder = makeEntity(DocsFolderEntity, {
        organizationId: orgId,
        departments: [makeEntity(DepartmentEntity, { id: deptId })],
        positions: [makeEntity(PositionEntity, { id: posId })],
        documents: [],
      });

      repo.manager.createQueryBuilder.mockReturnValue(buildEmployeeQb([employee]) as any);
      // DISTINCT in the query ensures only one result even if both dept and pos match
      repo.createQueryBuilder.mockReturnValue(buildQb([folder]) as any);

      const result = await service.getForEmployee(spaceId, user);

      expect(result).toHaveLength(1);
    });

    it('возвращает пустой список если у пользователя нет personId', async () => {
      const user = makeEntity(UserEntity, { personId: null });

      const result = await service.getForEmployee(spaceId, user);

      expect(result).toHaveLength(0);
      expect(repo.manager.createQueryBuilder).not.toHaveBeenCalled();
    });

    it('возвращает пустой список если у пользователя нет записей сотрудника', async () => {
      const user = makeEntity(UserEntity, { personId: randomUUID() });

      repo.manager.createQueryBuilder.mockReturnValue(buildEmployeeQb([]) as any);

      const result = await service.getForEmployee(spaceId, user);

      expect(result).toHaveLength(0);
      expect(repo.createQueryBuilder).not.toHaveBeenCalled();
    });

    describe('параметры запроса к сотрудникам', () => {
      it('передаёт personId в условие WHERE запроса к сотрудникам', async () => {
        const personId = randomUUID();
        const user = makeEntity(UserEntity, { personId });
        const employeeQb = buildEmployeeQb([]);
        repo.manager.createQueryBuilder.mockReturnValue(employeeQb as any);

        await service.getForEmployee(spaceId, user);

        expect(employeeQb.where).toHaveBeenCalledWith('employee.personId = :personId', {
          personId,
        });
      });

      it('передаёт spaceId в условие innerJoin для фильтрации по организации', async () => {
        const user = makeEntity(UserEntity, { personId: randomUUID() });
        const employeeQb = buildEmployeeQb([]);
        repo.manager.createQueryBuilder.mockReturnValue(employeeQb as any);

        await service.getForEmployee(spaceId, user);

        expect(employeeQb.innerJoin).toHaveBeenCalledWith(
          'employee.organization',
          'org',
          'org.space_id = :spaceId',
          { spaceId },
        );
      });

      it('фильтрует уволенных сотрудников через andWhere с dismissed_date', async () => {
        const user = makeEntity(UserEntity, { personId: randomUUID() });
        const employeeQb = buildEmployeeQb([]);
        repo.manager.createQueryBuilder.mockReturnValue(employeeQb as any);

        await service.getForEmployee(spaceId, user);

        expect(employeeQb.andWhere).toHaveBeenCalledWith(
          '(employee.dismissed_date IS NULL OR employee.dismissed_date > CURRENT_DATE)',
        );
      });
    });

    describe('параметры запроса к папкам', () => {
      it('передаёт spaceId в WHERE запроса к папкам', async () => {
        const employee = makeEmployee();
        const user = makeEntity(UserEntity, { personId: randomUUID() });
        const employeeQb = buildEmployeeQb([employee]);
        const folderQb = buildQb([]);
        repo.manager.createQueryBuilder.mockReturnValue(employeeQb as any);
        repo.createQueryBuilder.mockReturnValue(folderQb as any);

        await service.getForEmployee(spaceId, user);

        expect(folderQb.where).toHaveBeenCalledWith('folder.space_id = :spaceId', { spaceId });
      });

      it('передаёт organizationIds из записей сотрудника в andWhere', async () => {
        const orgId = randomUUID();
        const employee = makeEmployee({ organizationId: orgId });
        const user = makeEntity(UserEntity, { personId: randomUUID() });
        const employeeQb = buildEmployeeQb([employee]);
        const folderQb = buildQb([]);
        repo.manager.createQueryBuilder.mockReturnValue(employeeQb as any);
        repo.createQueryBuilder.mockReturnValue(folderQb as any);

        await service.getForEmployee(spaceId, user);

        expect(folderQb.andWhere).toHaveBeenCalledWith(
          'folder.organization_id IN (:...organizationIds)',
          { organizationIds: [orgId] },
        );
      });

      it('передаёт departmentIds и positionIds в условие фильтрации папок', async () => {
        const deptId = randomUUID();
        const posId = randomUUID();
        const employee = makeEmployee({ departmentId: deptId, positionId: posId });
        const user = makeEntity(UserEntity, { personId: randomUUID() });
        const employeeQb = buildEmployeeQb([employee]);
        const folderQb = buildQb([]);
        repo.manager.createQueryBuilder.mockReturnValue(employeeQb as any);
        repo.createQueryBuilder.mockReturnValue(folderQb as any);

        await service.getForEmployee(spaceId, user);

        const andWhereCalls = (folderQb.andWhere as jest.Mock).mock.calls;
        const deptPosCall = andWhereCalls.find(([, params]) => params?.departmentIds);
        expect(deptPosCall).toBeDefined();
        expect(deptPosCall[1]).toEqual({ departmentIds: [deptId], positionIds: [posId] });
      });

      it('SQL содержит NOT EXISTS для папок без ограничений по отделу и должности', async () => {
        const employee = makeEmployee();
        const user = makeEntity(UserEntity, { personId: randomUUID() });
        const employeeQb = buildEmployeeQb([employee]);
        const folderQb = buildQb([]);
        repo.manager.createQueryBuilder.mockReturnValue(employeeQb as any);
        repo.createQueryBuilder.mockReturnValue(folderQb as any);

        await service.getForEmployee(spaceId, user);

        const andWhereCalls = (folderQb.andWhere as jest.Mock).mock.calls;
        const deptPosCall = andWhereCalls.find(([, params]) => params?.departmentIds);
        const sql: string = deptPosCall[0];

        expect(sql).toContain('NOT EXISTS (SELECT 1 FROM docs_folders_departments');
        expect(sql).toContain('NOT EXISTS (SELECT 1 FROM docs_folders_positions');
      });

      it('SQL содержит EXISTS с IN (:...departmentIds) для совпадения по отделу', async () => {
        const employee = makeEmployee();
        const user = makeEntity(UserEntity, { personId: randomUUID() });
        const employeeQb = buildEmployeeQb([employee]);
        const folderQb = buildQb([]);
        repo.manager.createQueryBuilder.mockReturnValue(employeeQb as any);
        repo.createQueryBuilder.mockReturnValue(folderQb as any);

        await service.getForEmployee(spaceId, user);

        const andWhereCalls = (folderQb.andWhere as jest.Mock).mock.calls;
        const deptPosCall = andWhereCalls.find(([, params]) => params?.departmentIds);
        const sql: string = deptPosCall[0];

        expect(sql).toContain('dfd.department_id IN (:...departmentIds)');
      });

      it('SQL содержит EXISTS с IN (:...positionIds) для совпадения по должности', async () => {
        const employee = makeEmployee();
        const user = makeEntity(UserEntity, { personId: randomUUID() });
        const employeeQb = buildEmployeeQb([employee]);
        const folderQb = buildQb([]);
        repo.manager.createQueryBuilder.mockReturnValue(employeeQb as any);
        repo.createQueryBuilder.mockReturnValue(folderQb as any);

        await service.getForEmployee(spaceId, user);

        const andWhereCalls = (folderQb.andWhere as jest.Mock).mock.calls;
        const deptPosCall = andWhereCalls.find(([, params]) => params?.departmentIds);
        const sql: string = deptPosCall[0];

        expect(sql).toContain('dfp.position_id IN (:...positionIds)');
      });

      it('объединяет departmentIds и positionIds от нескольких сотрудников', async () => {
        const deptId1 = randomUUID();
        const deptId2 = randomUUID();
        const posId1 = randomUUID();
        const posId2 = randomUUID();
        const employee1 = makeEmployee({ departmentId: deptId1, positionId: posId1 });
        const employee2 = makeEmployee({ departmentId: deptId2, positionId: posId2 });
        const user = makeEntity(UserEntity, { personId: randomUUID() });
        const employeeQb = buildEmployeeQb([employee1, employee2]);
        const folderQb = buildQb([]);
        repo.manager.createQueryBuilder.mockReturnValue(employeeQb as any);
        repo.createQueryBuilder.mockReturnValue(folderQb as any);

        await service.getForEmployee(spaceId, user);

        const andWhereCalls = (folderQb.andWhere as jest.Mock).mock.calls;
        const deptPosCall = andWhereCalls.find(([, params]) => params?.departmentIds);
        expect(deptPosCall[1]).toEqual({
          departmentIds: expect.arrayContaining([deptId1, deptId2]),
          positionIds: expect.arrayContaining([posId1, posId2]),
        });
      });

      it('объединяет organizationIds от нескольких сотрудников в разных организациях', async () => {
        const orgId1 = randomUUID();
        const orgId2 = randomUUID();
        const employee1 = makeEmployee({ organizationId: orgId1 });
        const employee2 = makeEmployee({ organizationId: orgId2 });
        const user = makeEntity(UserEntity, { personId: randomUUID() });
        const employeeQb = buildEmployeeQb([employee1, employee2]);
        const folderQb = buildQb([]);
        repo.manager.createQueryBuilder.mockReturnValue(employeeQb as any);
        repo.createQueryBuilder.mockReturnValue(folderQb as any);

        await service.getForEmployee(spaceId, user);

        expect(folderQb.andWhere).toHaveBeenCalledWith(
          'folder.organization_id IN (:...organizationIds)',
          { organizationIds: expect.arrayContaining([orgId1, orgId2]) },
        );
      });

      it('подключает связанные сущности через leftJoinAndSelect', async () => {
        const employee = makeEmployee();
        const user = makeEntity(UserEntity, { personId: randomUUID() });
        const employeeQb = buildEmployeeQb([employee]);
        const folderQb = buildQb([]);
        repo.manager.createQueryBuilder.mockReturnValue(employeeQb as any);
        repo.createQueryBuilder.mockReturnValue(folderQb as any);

        await service.getForEmployee(spaceId, user);

        expect(folderQb.leftJoinAndSelect).toHaveBeenCalledWith('folder.documents', 'doc');
        expect(folderQb.leftJoinAndSelect).toHaveBeenCalledWith('folder.departments', 'dept');
        expect(folderQb.leftJoinAndSelect).toHaveBeenCalledWith('folder.positions', 'pos');
      });

      it('использует distinct для исключения дублирующихся папок', async () => {
        const employee = makeEmployee();
        const user = makeEntity(UserEntity, { personId: randomUUID() });
        const employeeQb = buildEmployeeQb([employee]);
        const folderQb = buildQb([]);
        repo.manager.createQueryBuilder.mockReturnValue(employeeQb as any);
        repo.createQueryBuilder.mockReturnValue(folderQb as any);

        await service.getForEmployee(spaceId, user);

        expect(folderQb.distinct).toHaveBeenCalledWith(true);
      });
    });
  });

  // --- Тест удаления ---

  describe('delete', () => {
    it('должен удалить папку', async () => {
      const folder = makeEntity(DocsFolderEntity, { spaceId });
      repo.findOneBy.mockResolvedValue(folder);
      repo.delete.mockResolvedValue({ affected: 1, raw: [] });

      await expect(service.delete(spaceId, folder.id)).resolves.toBeUndefined();
      expect(repo.delete).toHaveBeenCalledWith({ id: folder.id });
    });

    it('выбрасывает NotFoundException если папка не найдена', async () => {
      repo.findOneBy.mockResolvedValue(null);

      await expect(service.delete(spaceId, randomUUID())).rejects.toThrow(NotFoundException);
      expect(repo.delete).not.toHaveBeenCalled();
    });
  });
});

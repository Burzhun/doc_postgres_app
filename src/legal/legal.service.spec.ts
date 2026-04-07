import { BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';

import { ApplicationEntity } from '../domains/applications/entities/application.entity';
import { DocumentEntity } from '../domains/documents/entities/document.entity';
import { NqesSignatureEntity } from '../domains/nqes/entities/nqes-signature.entity';
import { OrganizationEntity } from '../domains/organizations/entities/organization.entity';
import { PersonEntity } from '../domains/people/entities/person.entity';
import { PositionEntity } from '../domains/positions/entities/position.entity';
import { QesEntity } from '../domains/signatures/entities/qes.entity';
import { SesEntity } from '../domains/signatures/entities/ses.entity';
import { StatementEntity } from '../domains/statements/entities/statement.entity';
import { StatementAnswerEntity } from '../domains/statements/entities/statement-answer.entity';
import { UserEntity } from '../domains/users/entities/user.entity';
import { UserRole } from '../domains/users/users.constants';
import { FileEntity } from '../files/entities/file.entity';
import { FilesService } from '../files/files.service';
import { makeEntity } from '../shared/tests/make-entity';
import { createMockEntityManager } from '../shared/tests/mock-repository';

import { LegalService } from './legal.service';

describe('[LegalService]: генерация XML ВРЕДЦ', () => {
  let service: LegalService;
  let filesService: jest.Mocked<FilesService>;

  beforeEach(async () => {
    filesService = { uploadFileAsBuffer: jest.fn() } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [LegalService, { provide: FilesService, useValue: filesService }],
    }).compile();

    service = module.get(LegalService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  // ─── factories ───────────────────────────────────────────────────────────────

  const makeOrg = (overrides: Partial<OrganizationEntity> = {}) =>
    makeEntity(OrganizationEntity, {
      shortName: 'ООО "Тест"',
      inn: '1234567890',
      ogrn: '1234567890123',
      kpp: null,
      ...overrides,
    });

  const makeFile = (overrides: Partial<FileEntity> = {}) =>
    makeEntity(FileEntity, { name: 'file.pdf', size: 1024, ...overrides });

  const makePerson = (overrides: Partial<PersonEntity> = {}) =>
    makeEntity(PersonEntity, {
      firstName: 'Иван',
      lastName: 'Иванов',
      patronymic: 'Иванович',
      phoneNumber: '23232323',
      snils: '12345678901',
      email: 'email1',
      employees: [],
      externalId: null,

      ...overrides,
    }) as PersonEntity;

  const makeUser = (role: UserRole, overrides: Partial<UserEntity> = {}): UserEntity =>
    makeEntity(UserEntity, {
      role,
      person: makePerson(),
      hiringCandidate: null,
      ...overrides,
    });

  const makeDocument = (overrides: Partial<DocumentEntity> = {}): DocumentEntity =>
    makeEntity<DocumentEntity>(DocumentEntity, {
      organization: makeOrg(),
      documentType: {
        name: 'Приказ',
        mintrudDocumentType: { code: '001' },
      } as any,
      number: 'ДОК-001',
      date: '2024-01-15',
      originalFile: makeFile({ name: 'original.pdf', size: 2048 }),
      printFormFile: makeFile({ name: 'print_form.pdf', size: 512 }),
      wredcDataFileId: null,
      ...overrides,
    });

  const makeApplication = (overrides: Partial<ApplicationEntity> = {}): ApplicationEntity =>
    makeEntity(ApplicationEntity, {
      employee: { organization: makeOrg() } as any,
      applicationType: {
        name: 'Заявление о приёме',
        mintrudDocumentType: { code: '002' },
      } as any,
      file: makeFile({ name: 'app.pdf', size: 1024 }),
      printFormFile: makeFile({ name: 'app_print.pdf', size: 256 }),
      wredcDataFileId: null,
      ...overrides,
    });

  const makeStatement = (overrides: Partial<StatementEntity> = {}): StatementEntity =>
    makeEntity(StatementEntity, {
      employee: { organization: makeOrg() } as any,
      type: {
        name: 'Заявление',
        mintrudDocumentType: { code: '003' },
      } as any,
      number: 'ЗАЯ-001',
      answer: null,
      flowCompletedAt: null,
      requestCreatedAt: new Date('2024-02-01'),
      ...overrides,
    });

  const makeStatementAnswer = (
    overrides: Partial<StatementAnswerEntity> = {},
  ): StatementAnswerEntity =>
    makeEntity(StatementAnswerEntity, {
      file: makeFile({ name: 'stmt.pdf', size: 512 }),
      printFormFile: makeFile({ name: 'stmt_print.pdf', size: 256 }),
      wredcDataFileId: null,
      ...overrides,
    });

  const makeSesSignature = (user: UserEntity): SesEntity =>
    makeEntity(SesEntity, {
      id: randomUUID(),
      userId: user.id,
      user,
      signedAt: new Date('2024-01-15'),
    });

  const makeQesSignature = (user: UserEntity): QesEntity =>
    makeEntity(QesEntity, {
      id: randomUUID(),
      userId: user.id,
      user,
      signedAt: new Date('2024-01-15'),
      signatureFile: makeFile({ name: 'sig.p7s', size: 256 }),
      poa: null,
    });

  const makeNqesSignature = (user: UserEntity): NqesSignatureEntity =>
    makeEntity(NqesSignatureEntity, {
      id: randomUUID(),
      userId: user.id,
      user,
      signedAt: new Date('2024-01-15'),
      signatureFile: makeFile({ name: 'nqes_sig.p7s', size: 128 }),
    });

  // ─── helpers ─────────────────────────────────────────────────────────────────

  /** Returns a fresh mock EntityManager that returns empty arrays for all three signature queries */
  const makeEm = () => {
    const em = createMockEntityManager();
    em.find
      .mockResolvedValueOnce([]) // SES
      .mockResolvedValueOnce([]) // QES
      .mockResolvedValueOnce([]); // NQES
    return em;
  };

  const mockXmlFile = () => {
    const xmlFile = makeEntity(FileEntity, { id: randomUUID() });
    filesService.uploadFileAsBuffer.mockResolvedValue(xmlFile as any);
    return xmlFile;
  };

  // ─── error cases ─────────────────────────────────────────────────────────────

  describe('Ошибки валидации', () => {
    it('Должен выбросить InternalServerErrorException, если organization не определена у DocumentEntity', async () => {
      const doc = makeDocument({ organization: undefined });
      const em = createMockEntityManager();

      await expect(service.generateWredcDataXMLAndSave(doc, em)).rejects.toThrow(
        new InternalServerErrorException('(generateWredcData) organization is undefined'),
      );
    });

    it('Должен выбросить InternalServerErrorException, если organization не определена у ApplicationEntity', async () => {
      const doc = makeApplication({ employee: { organization: undefined } as any });
      const em = createMockEntityManager();

      await expect(service.generateWredcDataXMLAndSave(doc, em)).rejects.toThrow(
        new InternalServerErrorException('(generateWredcData) organization is undefined'),
      );
    });

    it('Должен выбросить InternalServerErrorException, если attachmentFile не определён у DocumentEntity', async () => {
      const doc = makeDocument({ printFormFile: undefined });
      const em = createMockEntityManager();

      await expect(service.generateWredcDataXMLAndSave(doc, em)).rejects.toThrow(
        new InternalServerErrorException('Attachment file is undefined'),
      );
    });

    it('Должен выбросить InternalServerErrorException, если docType не определён у StatementEntity', async () => {
      const doc = makeStatement({ type: { name: 'Заявление', mintrudDocumentType: null } as any });
      const em = createMockEntityManager();

      await expect(
        service.generateWredcDataXMLAndSave(doc, em, makeStatementAnswer()),
      ).rejects.toThrow(new InternalServerErrorException('Document type is undefined'));
    });

    it('Должен выбросить BadRequestException, если у подписанта нет СНИЛС', async () => {
      const user = makeUser(UserRole.EMPLOYEE, {
        person: makePerson({ snils: null as any }),
      });
      const doc = makeDocument();
      const em = createMockEntityManager();

      em.find
        .mockResolvedValueOnce([makeSesSignature(user)]) // SES with user without snils
        .mockResolvedValueOnce([]) // QES
        .mockResolvedValueOnce([]); // NQES

      await expect(service.generateWredcDataXMLAndSave(doc, em)).rejects.toThrow(
        new BadRequestException('Не указан снилс'),
      );
    });
  });

  // ─── DocumentEntity ───────────────────────────────────────────────────────────

  describe('[DocumentEntity]', () => {
    it('Должен загрузить XML файл и обновить wredcDataFileId документа', async () => {
      const doc = makeDocument();
      const em = makeEm();
      const xmlFile = mockXmlFile();
      em.save.mockResolvedValue(doc);

      await service.generateWredcDataXMLAndSave(doc, em);

      expect(filesService.uploadFileAsBuffer).toHaveBeenCalledWith(
        expect.any(Buffer),
        'wredc_data.xml',
        'application/xml',
        em,
      );
      expect(em.save).toHaveBeenCalledWith(
        expect.objectContaining({ wredcDataFileId: xmlFile.id }),
      );
    });

    it('Должен запросить подписи SES, QES и NQES по documentId', async () => {
      const doc = makeDocument();
      const em = makeEm();
      mockXmlFile();
      em.save.mockResolvedValue(doc);

      await service.generateWredcDataXMLAndSave(doc, em);

      expect(em.find).toHaveBeenCalledTimes(3);
      expect(em.find).toHaveBeenNthCalledWith(
        1,
        SesEntity,
        expect.objectContaining({
          where: expect.objectContaining({ documentId: doc.id }),
        }),
      );
      expect(em.find).toHaveBeenNthCalledWith(
        2,
        QesEntity,
        expect.objectContaining({
          where: expect.objectContaining({ documentId: doc.id }),
        }),
      );
      expect(em.find).toHaveBeenNthCalledWith(
        3,
        NqesSignatureEntity,
        expect.objectContaining({
          where: expect.objectContaining({ documentId: doc.id }),
        }),
      );
    });

    it('Должен включить SES подпись сотрудника в employeeinfo XML', async () => {
      const user = makeUser(UserRole.EMPLOYEE);
      const ses = makeSesSignature(user);
      const doc = makeDocument();
      const em = createMockEntityManager();

      em.find.mockResolvedValueOnce([ses]).mockResolvedValueOnce([]).mockResolvedValueOnce([]);

      let capturedBuffer: Buffer | undefined;
      filesService.uploadFileAsBuffer.mockImplementation(async (buf: Buffer) => {
        capturedBuffer = buf;
        return makeEntity(FileEntity, { id: randomUUID() }) as any;
      });
      em.save.mockResolvedValue(doc);

      await service.generateWredcDataXMLAndSave(doc, em);

      expect(capturedBuffer).toBeDefined();
      const xml = capturedBuffer!.toString('utf-8');
      expect(xml).toContain(user.person!.lastName);
      expect(xml).toContain(user.person!.firstName);
    });

    it('Должен включить QES подпись руководителя в блок signature XML', async () => {
      const manager = makeUser(UserRole.MANAGER);
      const qes = makeQesSignature(manager);
      const doc = makeDocument();
      const em = createMockEntityManager();

      em.find.mockResolvedValueOnce([]).mockResolvedValueOnce([qes]).mockResolvedValueOnce([]);

      let capturedBuffer: Buffer | undefined;
      filesService.uploadFileAsBuffer.mockImplementation(async (buf: Buffer) => {
        capturedBuffer = buf;
        return makeEntity(FileEntity, { id: randomUUID() }) as any;
      });
      em.save.mockResolvedValue(doc);

      await service.generateWredcDataXMLAndSave(doc, em);

      expect(capturedBuffer).toBeDefined();
      const xml = capturedBuffer!.toString('utf-8');
      expect(xml).toContain(qes.signatureFile!.name);
    });

    it('Должен включить NQES подпись сотрудника в employeeinfo XML', async () => {
      const user = makeUser(UserRole.EMPLOYEE);
      const nqes = makeNqesSignature(user);
      const doc = makeDocument();
      const em = createMockEntityManager();

      em.find.mockResolvedValueOnce([]).mockResolvedValueOnce([]).mockResolvedValueOnce([nqes]);

      let capturedBuffer: Buffer | undefined;
      filesService.uploadFileAsBuffer.mockImplementation(async (buf: Buffer) => {
        capturedBuffer = buf;
        return makeEntity(FileEntity, { id: randomUUID() }) as any;
      });
      em.save.mockResolvedValue(doc);

      await service.generateWredcDataXMLAndSave(doc, em);

      expect(capturedBuffer).toBeDefined();
      const xml = capturedBuffer!.toString('utf-8');
      expect(xml).toContain(nqes.signatureFile!.name);
    });

    it('Должен включить powerOfAttorney в QES подпись менеджера, если задан poa.xmlFile', async () => {
      const manager = makeUser(UserRole.MANAGER);
      const poaFile = makeFile({ name: 'poa.xml', size: 300 });
      const qes = makeQesSignature(manager);
      qes.poa = { xmlFile: poaFile } as any;

      const doc = makeDocument();
      const em = createMockEntityManager();

      em.find.mockResolvedValueOnce([]).mockResolvedValueOnce([qes]).mockResolvedValueOnce([]);

      let capturedBuffer: Buffer | undefined;
      filesService.uploadFileAsBuffer.mockImplementation(async (buf: Buffer) => {
        capturedBuffer = buf;
        return makeEntity(FileEntity, { id: randomUUID() }) as any;
      });
      em.save.mockResolvedValue(doc);

      await service.generateWredcDataXMLAndSave(doc, em);

      expect(capturedBuffer).toBeDefined();
      const xml = capturedBuffer!.toString('utf-8');
      expect(xml).toContain(poaFile.name);
    });

    it('Должен использовать "б/н", если номер документа не задан', async () => {
      const doc = makeDocument({ number: null });
      const em = makeEm();
      let capturedBuffer: Buffer | undefined;
      filesService.uploadFileAsBuffer.mockImplementation(async (buf: Buffer) => {
        capturedBuffer = buf;
        return makeEntity(FileEntity, { id: randomUUID() }) as any;
      });
      em.save.mockResolvedValue(doc);

      await service.generateWredcDataXMLAndSave(doc, em);

      const xml = capturedBuffer!.toString('utf-8');
      expect(xml).toContain('б/н');
    });

    it('Должен включить должность сотрудника, если она задана', async () => {
      const position = makeEntity(PositionEntity, { name: 'Инженер' });
      const person = makePerson({ employees: [{ position } as any] });
      const user = makeUser(UserRole.EMPLOYEE, { person });
      const ses = makeSesSignature(user);
      const doc = makeDocument();
      const em = createMockEntityManager();

      em.find.mockResolvedValueOnce([ses]).mockResolvedValueOnce([]).mockResolvedValueOnce([]);

      let capturedBuffer: Buffer | undefined;
      filesService.uploadFileAsBuffer.mockImplementation(async (buf: Buffer) => {
        capturedBuffer = buf;
        return makeEntity(FileEntity, { id: randomUUID() }) as any;
      });
      em.save.mockResolvedValue(doc);

      await service.generateWredcDataXMLAndSave(doc, em);

      const xml = capturedBuffer!.toString('utf-8');
      expect(xml).toContain('Инженер');
    });
  });

  // ─── ApplicationEntity ────────────────────────────────────────────────────────

  describe('[ApplicationEntity]', () => {
    it('Должен загрузить XML и обновить wredcDataFileId заявления', async () => {
      const doc = makeApplication();
      const em = makeEm();
      const xmlFile = mockXmlFile();
      em.save.mockResolvedValue(doc);

      await service.generateWredcDataXMLAndSave(doc, em);

      expect(filesService.uploadFileAsBuffer).toHaveBeenCalledTimes(1);
      expect(em.save).toHaveBeenCalledWith(
        expect.objectContaining({ wredcDataFileId: xmlFile.id }),
      );
    });

    it('Должен запросить подписи по applicationId', async () => {
      const doc = makeApplication();
      const em = makeEm();
      mockXmlFile();
      em.save.mockResolvedValue(doc);

      await service.generateWredcDataXMLAndSave(doc, em);

      expect(em.find).toHaveBeenNthCalledWith(
        1,
        SesEntity,
        expect.objectContaining({
          where: expect.objectContaining({ applicationId: doc.id }),
        }),
      );
    });
  });

  // ─── StatementEntity ──────────────────────────────────────────────────────────

  describe('[StatementEntity]', () => {
    it('Должен сохранить wredcDataFileId в statementPart, а не в statement', async () => {
      const doc = makeStatement();
      const statementPart = makeStatementAnswer();
      const em = makeEm();
      const xmlFile = mockXmlFile();
      em.save.mockResolvedValue(statementPart);

      await service.generateWredcDataXMLAndSave(doc, em, statementPart);

      expect(statementPart.wredcDataFileId).toBe(xmlFile.id);
      expect(em.save).toHaveBeenCalledWith(statementPart);
    });

    it('Должен использовать flowCompletedAt как дату, если задан answer и flowCompletedAt', async () => {
      const flowCompletedAt = new Date('2024-03-10');
      const doc = makeStatement({
        answer: {} as any,
        flowCompletedAt,
      });
      const statementPart = makeStatementAnswer();
      const em = makeEm();

      let capturedBuffer: Buffer | undefined;
      filesService.uploadFileAsBuffer.mockImplementation(async (buf: Buffer) => {
        capturedBuffer = buf;
        return makeEntity(FileEntity, { id: randomUUID() }) as any;
      });
      em.save.mockResolvedValue(statementPart);

      await service.generateWredcDataXMLAndSave(doc, em, statementPart);

      const xml = capturedBuffer!.toString('utf-8');
      expect(xml).toContain('2024-03-10');
    });

    it('Должен использовать requestCreatedAt как дату, если answer отсутствует', async () => {
      const doc = makeStatement({ answer: null, requestCreatedAt: new Date('2024-02-20') });
      const statementPart = makeStatementAnswer();
      const em = makeEm();

      let capturedBuffer: Buffer | undefined;
      filesService.uploadFileAsBuffer.mockImplementation(async (buf: Buffer) => {
        capturedBuffer = buf;
        return makeEntity(FileEntity, { id: randomUUID() }) as any;
      });
      em.save.mockResolvedValue(statementPart);

      await service.generateWredcDataXMLAndSave(doc, em, statementPart);

      const xml = capturedBuffer!.toString('utf-8');
      expect(xml).toContain('2024-02-20');
    });

    it('Должен запросить подписи по statementId', async () => {
      const doc = makeStatement();
      const statementPart = makeStatementAnswer();
      const em = makeEm();
      mockXmlFile();
      em.save.mockResolvedValue(statementPart);

      await service.generateWredcDataXMLAndSave(doc, em, statementPart);

      expect(em.find).toHaveBeenNthCalledWith(
        1,
        SesEntity,
        expect.objectContaining({
          where: expect.objectContaining({ statementId: doc.id }),
        }),
      );
    });
  });
});

import { NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { PDFDocument } from 'pdf-lib';
import { of } from 'rxjs';
import { EntityManager } from 'typeorm';

import { ApplicationEntity } from '../domains/applications/entities/application.entity';
import { DocumentEntity } from '../domains/documents/entities/document.entity';
import { NqesSignatureEntity } from '../domains/nqes/entities/nqes-signature.entity';
import { PersonEntity } from '../domains/people/entities/person.entity';
import { ReviewEntity } from '../domains/reviews/entities/review.entity';
import { RouteEntity } from '../domains/routes/entities/route.entity';
import { StageActionType } from '../domains/routes-templates/entities/stage-template.entity';
import { QesEntity } from '../domains/signatures/entities/qes.entity';
import { SesEntity } from '../domains/signatures/entities/ses.entity';
import { FileEntity } from '../files/entities/file.entity';
import { FilesService } from '../files/files.service';
import { CONVERTER_SERVICE } from '../shared/constants/services';
import { makeEntity } from '../shared/tests/make-entity';
import { createMockEntityManager } from '../shared/tests/mock-repository';

import { PdfService } from './pdf.service';

describe('[PdfService]', () => {
  let service: PdfService;
  let filesService: jest.Mocked<FilesService>;
  let em: jest.Mocked<EntityManager>;
  let converterService: { send: jest.Mock };

  beforeEach(async () => {
    filesService = {
      uploadFileAsBuffer: jest.fn(),
      getFileById: jest.fn(),
      updateS3File: jest.fn(),
    } as any;
    em = createMockEntityManager();
    converterService = { send: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PdfService,
        { provide: FilesService, useValue: filesService },
        { provide: ConfigService, useValue: { get: jest.fn() } },
        { provide: EntityManager, useValue: em },
        { provide: CONVERTER_SERVICE, useValue: converterService },
      ],
    }).compile();

    service = module.get(PdfService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  // ─── factories ───────────────────────────────────────────────────────────────

  const makePerson = (overrides: Partial<PersonEntity> = {}) =>
    makeEntity(PersonEntity, {
      firstName: 'Иван',
      lastName: 'Иванов',
      patronymic: 'Иванович',
      snils: '12345678901',
      externalId: null,
      ...overrides,
    }) as PersonEntity;

  const makeDocument = (overrides: Partial<DocumentEntity> = {}): DocumentEntity =>
    makeEntity(DocumentEntity, {
      id: randomUUID(),
      creatorId: randomUUID(),
      creator: makePerson(),
      route: makeEntity(RouteEntity, {}),
      flowStartedAt: null,
      flowCompletedAt: null,
      createdAt: new Date('2024-01-10'),
      rejectReason: null,
      documentType: { name: 'Приказ' } as any,
      ...overrides,
    });

  const makeApplication = (overrides: Partial<ApplicationEntity> = {}): ApplicationEntity =>
    makeEntity(ApplicationEntity, {
      id: randomUUID(),
      employee: { person: makePerson() } as any,
      createdAt: new Date('2024-01-10'),
      rejectReason: null,
      applicationType: { name: 'Заявление о приёме' } as any,
      ...overrides,
    });

  const makeQes = (overrides: Partial<QesEntity> = {}): QesEntity =>
    makeEntity(QesEntity, {
      id: randomUUID(),
      issuer: 'ООО "УЦ"',
      thumbprint: 'AABBCCDD',
      subject: 'CN=Иванов Иван',
      validFrom: new Date('2023-01-01'),
      validTo: new Date('2024-01-01'),
      signedAt: new Date('2024-01-15'),
      person: makePerson(),
      ...overrides,
    });

  const makeNqes = (overrides: Partial<NqesSignatureEntity> = {}): NqesSignatureEntity =>
    makeEntity(NqesSignatureEntity, {
      id: randomUUID(),
      thumbprint: '11223344',
      validFrom: new Date('2023-06-01'),
      validTo: new Date('2024-06-01'),
      signedAt: new Date('2024-01-15'),
      person: makePerson(),
      hiringCandidate: null,
      ...overrides,
    });

  const makeSes = (overrides: Partial<SesEntity> = {}): SesEntity =>
    makeEntity(SesEntity, {
      id: randomUUID(),
      signedAt: new Date('2024-01-15'),
      person: makePerson(),
      hiringCandidate: null,
      ...overrides,
    });

  // ─── convertToPdfAByBuffer ────────────────────────────────────────────────────

  describe('[convertToPdfAByBuffer]: конвертация буфера в PDF/A', () => {
    it('Должен отправить base64 в конвертер и вернуть буфер', async () => {
      const input = Buffer.from('test pdf data');
      const outputBase64 = Buffer.from('converted pdf').toString('base64');
      converterService.send.mockReturnValue(of({ base64: outputBase64 }));

      const result = await service.convertToPdfAByBuffer(input);

      expect(converterService.send).toHaveBeenCalledWith('convert-to-pdfa-base64', {
        base64: input.toString('base64'),
      });
      expect(result).toBeInstanceOf(Buffer);
      expect(result).toEqual(Buffer.from(outputBase64, 'base64'));
    });

    it('Должен выбросить Error, если конвертер вернул null', async () => {
      converterService.send.mockReturnValue(of(null));

      await expect(service.convertToPdfAByBuffer(Buffer.from('data'))).rejects.toThrow(
        'Ошибка конвертации в PDF/A-1a',
      );
    });
  });

  // ─── convertToPdfAByFileId ────────────────────────────────────────────────────

  describe('[convertToPdfAByFileId]: конвертация файла по ID в PDF/A', () => {
    it('Должен выбросить NotFoundException, если файл не найден', async () => {
      em.findOneBy.mockResolvedValue(null);

      await expect(service.convertToPdfAByFileId('non-existent-id')).rejects.toThrow(
        new NotFoundException('Файл не найден'),
      );
    });

    it('Должен выбросить Error, если конвертер вернул null', async () => {
      const file = makeEntity(FileEntity, { name: 'doc.pdf', size: 1024 });
      em.findOneBy.mockResolvedValue(file);
      converterService.send.mockReturnValue(of(null));

      await expect(service.convertToPdfAByFileId(file.id)).rejects.toThrow(
        'Ошибка конвертации в PDF/A-1a',
      );
    });

    it('Должен создать и сохранить FileEntity с данными конвертированного файла', async () => {
      const originalFile = makeEntity(FileEntity, { name: 'original.pdf', size: 512 });
      const convertedId = randomUUID();
      em.findOneBy.mockResolvedValue(originalFile);
      converterService.send.mockReturnValue(
        of({ id: convertedId, filename: 'converted.pdf', size: 1024 }),
      );
      const savedFile = makeEntity(FileEntity, { id: convertedId });
      em.save.mockResolvedValue(savedFile);

      const result = await service.convertToPdfAByFileId(originalFile.id);

      expect(converterService.send).toHaveBeenCalledWith('convert-to-pdfa', {
        fileId: originalFile.id,
        filename: originalFile.name,
      });
      expect(em.create).toHaveBeenCalledWith(FileEntity, {
        id: convertedId,
        name: 'converted.pdf',
        size: 1024,
      });
      expect(em.save).toHaveBeenCalledTimes(1);
      expect(result).toBe(savedFile);
    });

    it('Должен использовать переданный em вместо entityManager сервиса', async () => {
      const customEm = createMockEntityManager();
      const file = makeEntity(FileEntity, { name: 'doc.pdf', size: 100 });
      customEm.findOneBy.mockResolvedValue(file);
      converterService.send.mockReturnValue(
        of({ id: randomUUID(), filename: 'converted.pdf', size: 200 }),
      );
      customEm.save.mockResolvedValue(file);

      await service.convertToPdfAByFileId(file.id, customEm as any);

      expect(customEm.findOneBy).toHaveBeenCalledTimes(1);
      expect(em.findOneBy).not.toHaveBeenCalled();
    });
  });

  // ─── appendPdfFile ────────────────────────────────────────────────────────────

  describe('[appendPdfFile]: объединение PDF файлов', () => {
    it('Должен загрузить оба файла, скопировать страницы и вернуть объединённый буфер', async () => {
      const mockPage = {};
      const savedBytes = new Uint8Array([1, 2, 3]);
      const attachedFileMock = { getPageIndices: jest.fn().mockReturnValue([0]) };
      const mainFileMock = {
        copyPages: jest.fn().mockResolvedValue([mockPage]),
        addPage: jest.fn(),
        save: jest.fn().mockResolvedValue(savedBytes),
      };

      const loadSpy = jest
        .spyOn(PDFDocument, 'load')
        .mockResolvedValueOnce(mainFileMock as any)
        .mockResolvedValueOnce(attachedFileMock as any);

      const result = await service.appendPdfFile(new Uint8Array([10]), new Uint8Array([20]));

      expect(loadSpy).toHaveBeenCalledTimes(2);
      expect(mainFileMock.copyPages).toHaveBeenCalledWith(attachedFileMock, [0]);
      expect(mainFileMock.addPage).toHaveBeenCalledWith(mockPage);
      expect(mainFileMock.save).toHaveBeenCalled();
      expect(result).toBe(savedBytes);
    });
  });

  // ─── updateSignaturesPage ─────────────────────────────────────────────────────

  describe('[updateSignaturesPage]: обновление страницы подписей в документе', () => {
    const makeBytesMock = () => {
      const bytes = new Uint8Array([1]);
      const transformToByteArray = jest.fn().mockResolvedValue(bytes);
      return { body: { transformToByteArray }, contentType: 'application/pdf' };
    };

    it('Должен вернуть новый UUID, если originalFileId совпадает с printFormFileId', async () => {
      const fileId = randomUUID();
      const doc = makeDocument({ originalFileId: fileId, printFormFileId: fileId });

      (filesService.getFileById as jest.Mock).mockResolvedValue(makeBytesMock());

      const pdfDoc = { save: jest.fn().mockResolvedValue(new Uint8Array([2])) };
      jest.spyOn(PDFDocument, 'load').mockResolvedValue(pdfDoc as any);
      jest.spyOn(service, 'generateSignaturesFile').mockResolvedValue(Buffer.from('sig'));
      jest.spyOn(service, 'appendPdfFile').mockResolvedValue(new Uint8Array([3]));

      const result = await service.updateSignaturesPage(doc, []);

      expect(result).not.toBe(fileId);
      expect(filesService.getFileById).toHaveBeenCalledTimes(1);
      expect((filesService as any).updateS3File).toHaveBeenCalledWith(
        result,
        'Печатная_форма.pdf',
        expect.any(Uint8Array),
        'application/pdf',
        false,
      );
    });

    it('Должен перезаписать printFormFile и вернуть его id, если fileIds различаются', async () => {
      const originalFileId = randomUUID();
      const printFileId = randomUUID();
      const doc = makeDocument({ originalFileId, printFormFileId: printFileId });

      (filesService.getFileById as jest.Mock).mockResolvedValue(makeBytesMock());

      const originalPdfDoc = { getPageCount: jest.fn().mockReturnValue(1) };
      const printPdfDoc = {
        getPageCount: jest.fn().mockReturnValue(2),
        removePage: jest.fn(),
        save: jest.fn().mockResolvedValue(new Uint8Array([2])),
      };
      jest
        .spyOn(PDFDocument, 'load')
        .mockResolvedValueOnce(originalPdfDoc as any)
        .mockResolvedValueOnce(printPdfDoc as any);
      jest.spyOn(service, 'generateSignaturesFile').mockResolvedValue(Buffer.from('sig'));
      jest.spyOn(service, 'appendPdfFile').mockResolvedValue(new Uint8Array([3]));

      const result = await service.updateSignaturesPage(doc, []);

      expect(result).toBe(printFileId);
      expect(printPdfDoc.removePage).toHaveBeenCalledWith(1);
      expect((filesService as any).updateS3File).toHaveBeenCalledWith(
        printFileId,
        'Печатная_форма.pdf',
        expect.any(Uint8Array),
        'application/pdf',
        true,
      );
    });
  });

  // ─── generateSignaturesFile ───────────────────────────────────────────────────

  describe('[generateSignaturesFile]: генерация PDF с подписями', () => {
    let generatePdfSpy: jest.SpyInstance;

    beforeEach(() => {
      generatePdfSpy = jest
        .spyOn(service, 'generatePdf')
        .mockResolvedValue(Buffer.from('pdf-content'));
    });

    it('Должен передать данные QES подписи: издатель, отпечаток, срок действия', async () => {
      const qes = makeQes();
      const doc = makeDocument();

      await service.generateSignaturesFile(doc, [qes]);

      const [, data] = generatePdfSpy.mock.calls[0];
      const sigEntry = data.signatures[0];
      expect(sigEntry.certificateLines[0]).toContain('УКЭП');
      expect(sigEntry.certificateLines[0]).toContain(qes.issuer);
      expect(sigEntry.certificateLines[1]).toBe(qes.thumbprint);
    });

    it('Должен передать данные NQES подписи с "КАЛУГА АСТРАЛ"', async () => {
      const nqes = makeNqes();
      const doc = makeDocument();

      await service.generateSignaturesFile(doc, [nqes]);

      const [, data] = generatePdfSpy.mock.calls[0];
      const sigEntry = data.signatures[0];
      expect(sigEntry.certificateLines[0]).toContain('УНЭП');
      expect(sigEntry.certificateLines[0]).toContain('КАЛУГА АСТРАЛ');
      expect(sigEntry.certificateLines[1]).toBe(nqes.thumbprint);
    });

    it('Должен передать данные SES подписи с "ПЭП Эффектум КЭДО" и ID', async () => {
      const ses = makeSes();
      const doc = makeDocument();

      await service.generateSignaturesFile(doc, [ses]);

      const [, data] = generatePdfSpy.mock.calls[0];
      const sigEntry = data.signatures[0];
      expect(sigEntry.certificateLines[0]).toBe('ПЭП Эффектум КЭДО');
      expect(sigEntry.certificateLines[1]).toBe(ses.id);
    });

    it('Должен использовать subject как имя для QES подписи', async () => {
      const qes = makeQes({ subject: 'CN=Петров Пётр' });
      const doc = makeDocument();

      await service.generateSignaturesFile(doc, [qes]);

      const [, data] = generatePdfSpy.mock.calls[0];
      expect(data.signatures[0].name).toBe('CN=Петров Пётр');
    });

    it('Должен использовать person для имени NQES подписанта', async () => {
      const person = makePerson({ firstName: 'Анна', lastName: 'Сидорова', patronymic: null });
      const nqes = makeNqes({ person, hiringCandidate: null });
      const doc = makeDocument();

      await service.generateSignaturesFile(doc, [nqes]);

      const [, data] = generatePdfSpy.mock.calls[0];
      expect(data.signatures[0].name).toContain('Сидорова');
      expect(data.signatures[0].name).toContain('Анна');
    });

    it('Должен использовать hiringCandidate для имени SES подписанта, если задан', async () => {
      const candidate = { firstName: 'Кандидат', lastName: 'Тестов', patronymic: 'Олегович' };
      const ses = makeSes({ hiringCandidate: candidate as any });
      const doc = makeDocument();

      await service.generateSignaturesFile(doc, [ses]);

      const [, data] = generatePdfSpy.mock.calls[0];
      expect(data.signatures[0].name).toContain('Тестов');
    });

    it(`Должен включить 'Документ' в заголовок для DocumentEntity`, async () => {
      const doc = makeDocument();

      await service.generateSignaturesFile(doc, []);

      const [, data] = generatePdfSpy.mock.calls[0];

      expect(data.title).toBe(`Документ ${doc.id} подписан в системе Эффектум КЭДО`);
      // expect(data.title as string).toContain(doc.id);
    });

    it('Должен включить "Заявление" в заголовок для ApplicationEntity', async () => {
      const app = makeApplication();

      await service.generateSignaturesFile(app, []);

      const [, data] = generatePdfSpy.mock.calls[0];
      expect(data.title).toBe(`Заявление ${app.id} подписано в системе Эффектум КЭДО`);
    });
  });

  // ─── generateProtocolPdf ──────────────────────────────────────────────────────

  describe('[generateProtocolPdf]: генерация PDF протокола подписания', () => {
    let generatePdfSpy: jest.SpyInstance;

    beforeEach(() => {
      generatePdfSpy = jest
        .spyOn(service, 'generatePdf')
        .mockResolvedValue(Buffer.from('protocol-pdf'));
    });

    it('Должен вернуть { body, filename } с именем "Протокол_КЭДО.pdf"', async () => {
      const doc = makeDocument();

      const result = await service.generateProtocolPdf(doc, true);

      expect(result.filename).toBe('Протокол_КЭДО.pdf');
      expect(result.body).toBeInstanceOf(Buffer);
    });

    it('Должен добавить начальный этап "отправлен на подписание" для документа с flowStartedAt', async () => {
      const doc = makeDocument({ flowStartedAt: new Date('2024-01-10') });

      await service.generateProtocolPdf(doc, true);

      const [, data] = generatePdfSpy.mock.calls[0];
      expect(data.stages[0].actionType).toBe('Документ отправлен на подписание');
    });

    it('Должен добавить начальный этап "Заявление создано" для ApplicationEntity', async () => {
      const app = makeApplication();

      await service.generateProtocolPdf(app, false);

      const [, data] = generatePdfSpy.mock.calls[0];
      expect(data.stages[0].actionType).toBe('Заявление создано');
    });

    it('Должен запросить отзывы из БД, если документ завершён (flowCompletedAt задан)', async () => {
      const doc = makeDocument({ flowCompletedAt: new Date('2024-02-01') });
      em.find.mockResolvedValue([]);

      await service.generateProtocolPdf(doc, true);

      expect(em.find).toHaveBeenCalledWith(
        ReviewEntity,
        expect.objectContaining({ where: { documentId: doc.id } }),
      );
    });

    it('Не должен запрашивать отзывы, если документ не завершён', async () => {
      const doc = makeDocument({ flowCompletedAt: null });

      await service.generateProtocolPdf(doc, true);

      expect(em.find).not.toHaveBeenCalled();
    });

    it('Должен добавить этап ознакомления для каждого review', async () => {
      const person = makePerson({ firstName: 'Пётр', lastName: 'Петров', patronymic: null });
      const review = makeEntity(ReviewEntity, {
        user: { person } as any,
        sesSignature: { signedAt: new Date('2024-02-05') } as any,
      });
      const doc = makeDocument({ flowCompletedAt: new Date('2024-02-01') });
      em.find.mockResolvedValue([review]);

      await service.generateProtocolPdf(doc, true);

      const [, data] = generatePdfSpy.mock.calls[0];
      const reviewStage = data.stages.find((s: any) => s.actionType.includes('ознакомлен'));
      expect(reviewStage).toBeDefined();
      expect(reviewStage.name).toContain('Петров');
    });

    it('Должен добавить этап отклонения, если participant.rejectedAt задан', async () => {
      const rejectedAt = new Date('2024-01-20');
      const person = makePerson({ firstName: 'Семён', lastName: 'Семёнов', patronymic: null });
      const doc = makeDocument({
        rejectReason: 'Ошибка в документе',
        route: {
          stages: [
            {
              actionType: StageActionType.SIGNING,
              participants: [
                {
                  rejectedAt,
                  user: { person },
                  signingType: null,
                  signedAt: null,
                  approvedAt: null,
                  processedAt: null,
                  seenAt: null,
                  reviewedAt: null,
                },
              ],
            },
          ],
        } as any,
      });

      await service.generateProtocolPdf(doc, true);

      const [, data] = generatePdfSpy.mock.calls[0];
      const rejectEntry = data.stages.find((s: any) => s.actionType.includes('отклонен'));
      expect(rejectEntry).toBeDefined();
      expect(rejectEntry.actionType).toContain('Ошибка в документе');
    });

    it('Должен включить название документа в данные шаблона', async () => {
      const doc = makeDocument({ documentType: { name: 'Трудовой договор' } as any });

      await service.generateProtocolPdf(doc, true);

      const [, data] = generatePdfSpy.mock.calls[0];
      expect(data.docName).toBe('Трудовой договор');
    });
  });
});

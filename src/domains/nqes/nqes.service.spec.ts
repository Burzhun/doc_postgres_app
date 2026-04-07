import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import dayjs from 'dayjs';
import { randomUUID } from 'node:crypto';
import { EntityManager } from 'typeorm';

import { AstralEventsService } from '../../astral-platform/astral-events.service';
import { AstralFilesService } from '../../astral-platform/astral-files.service';
import { FilesService } from '../../files/files.service';
import { LegalService } from '../../legal/legal.service';
import { PdfService } from '../../pdf/pdf.service';
import { makeEntity } from '../../shared/tests/make-entity';
import {
  createMockEntityManager,
  MockedRepository,
  mockRepository,
} from '../../shared/tests/mock-repository';
import { ApplicationsService } from '../applications/applications.service';
import { DocumentsService } from '../documents/documents.service';
import { DocumentEntity } from '../documents/entities/document.entity';
import { CandidateEntity } from '../hiring/process/entities/candidate.entity';
import { PersonEntity } from '../people/entities/person.entity';
import { RoutesService } from '../routes/routes.service';
import { StatementsService } from '../statements/statements.service';

import { NqesCertificateEntity } from './entities/nqes-certificate.entity';
import {
  NqesIssueIdentificationType,
  NqesRegisterRequestEntity,
  RegisterNqesRequestCheckStatus,
} from './entities/nqes-register-request.entity';
import { NqesSignProcessEntity, NqesSignProcessStatus } from './entities/nqes-sign-process.entity';
import { NqesSignatureEntity } from './entities/nqes-signature.entity';
import { NqesErrors } from './nqes.constants';
import { NqesService } from './nqes.service';

describe('[NqesService]: сервис УНЭП', () => {
  let service: NqesService;
  let em: jest.Mocked<EntityManager>;
  let peopleRepo: MockedRepository<PersonEntity>;
  let candidateRepo: MockedRepository<CandidateEntity>;
  let certificatesRepo: MockedRepository<NqesCertificateEntity>;
  let issueRequestsRepo: MockedRepository<NqesRegisterRequestEntity>;

  let astralEventsService: jest.Mocked<AstralEventsService>;
  let astralFilesService: jest.Mocked<AstralFilesService>;

  beforeEach(async () => {
    em = createMockEntityManager();
    peopleRepo = mockRepository<PersonEntity>();
    candidateRepo = mockRepository<CandidateEntity>();
    certificatesRepo = mockRepository<NqesCertificateEntity>();
    issueRequestsRepo = mockRepository<NqesRegisterRequestEntity>();

    astralEventsService = {
      publishEvent: jest.fn(),
      waitFor: jest.fn(),
    } as any;

    astralFilesService = {
      postFileFromS3: jest.fn(),
      getFileById: jest.fn(),
      getFileMeta: jest.fn(),
      postFileBuffer: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NqesService,
        { provide: EntityManager, useValue: em },
        { provide: getRepositoryToken(PersonEntity), useValue: peopleRepo },
        { provide: getRepositoryToken(CandidateEntity), useValue: candidateRepo },
        { provide: getRepositoryToken(NqesCertificateEntity), useValue: certificatesRepo },
        { provide: getRepositoryToken(NqesRegisterRequestEntity), useValue: issueRequestsRepo },
        { provide: AstralEventsService, useValue: astralEventsService },
        { provide: AstralFilesService, useValue: astralFilesService },
        { provide: FilesService, useValue: { uploadFileAsBuffer: jest.fn() } },
        { provide: LegalService, useValue: { generateWredcDataXMLAndSave: jest.fn() } },
        { provide: RoutesService, useValue: { handleCurrentStage: jest.fn() } },
        { provide: PdfService, useValue: { updateSignaturesPage: jest.fn() } },
        { provide: DocumentsService, useValue: { findById: jest.fn(), getSignatures: jest.fn() } },
        {
          provide: ApplicationsService,
          useValue: { findById: jest.fn(), getSignatures: jest.fn() },
        },
        { provide: StatementsService, useValue: { findById: jest.fn(), getSignatures: jest.fn() } },
      ],
    }).compile();

    service = module.get(NqesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('[issueRequest]: выпуск УНЭП для физ. лица', () => {
    const spaceId = randomUUID();
    const personId = randomUUID();

    it('Должен выбросить BadRequestException, если физ. лицо не найдено', async () => {
      peopleRepo.findOneBy.mockResolvedValue(null);

      await expect(service.issueRequest(spaceId, personId, 'PERSONAL' as any)).rejects.toThrow(
        new BadRequestException(NqesErrors.PERSON_NOT_FOUND),
      );
    });

    it('Должен выбросить BadRequestException, если к физ. лицу не прикреплено заявление на выпуск УНЭП', async () => {
      peopleRepo.findOneBy.mockResolvedValue(
        makeEntity(PersonEntity, { nqesApplicationFileId: null }),
      );

      await expect(service.issueRequest(spaceId, personId, 'PERSONAL' as any)).rejects.toThrow(
        new BadRequestException(NqesErrors.NQES_APPLICATION_NOT_ATTACHED_PERSON),
      );
    });

    it('Должен выбросить BadRequestException, если к физ. лицу не прикреплен скан паспорта', async () => {
      peopleRepo.findOneBy.mockResolvedValue(
        makeEntity(PersonEntity, { nqesApplicationFileId: randomUUID(), passportScanFileId: null }),
      );

      await expect(service.issueRequest(spaceId, personId, 'PERSONAL' as any)).rejects.toThrow(
        new BadRequestException(NqesErrors.PASSPORT_SCAN_NOT_ATTACHED_PERSON),
      );
    });

    it('Должен выбросить BadRequestException, если к физ. лицу не прикреплен скан согласия на обработку ПДн', async () => {
      peopleRepo.findOneBy.mockResolvedValue(
        makeEntity(PersonEntity, {
          nqesApplicationFileId: randomUUID(),
          passportScanFileId: randomUUID(),
          consentPdnFileId: null,
        }),
      );

      await expect(service.issueRequest(spaceId, personId, 'PERSONAL' as any)).rejects.toThrow(
        new BadRequestException(NqesErrors.CONSENT_PDN_NOT_ATTACHED_PERSON),
      );
    });

    it('Должен выбросить BadRequestException, если запрос уже существует и нет ошибок', async () => {
      const eventId = randomUUID();
      peopleRepo.findOneBy.mockResolvedValue(
        makeEntity(PersonEntity, {
          nqesApplicationFileId: randomUUID(),
          passportScanFileId: randomUUID(),
          consentPdnFileId: randomUUID(),
        }),
      );
      issueRequestsRepo.findOne.mockResolvedValue(
        makeEntity(NqesRegisterRequestEntity, { checkErrors: null, clientError: null }),
      );

      await expect(
        service.issueRequest(spaceId, personId, 'PERSONAL' as any, false, eventId),
      ).rejects.toThrow(new BadRequestException(NqesErrors.ISSUE_REQUEST_ALREADY_EXISTS));
    });

    it('Должен создать и сохранить запрос на выпуск УНЭП с правильными данными', async () => {
      const person = makeEntity(PersonEntity, {
        id: personId,
        spaceId,
        nqesApplicationFileId: randomUUID(),
        passportScanFileId: randomUUID(),
        consentPdnFileId: randomUUID(),
        snils: 'snils1',
        issueDate: new Date(),
        birthDate: new Date(),
        departmentCode: 'code',
      });
      peopleRepo.findOneBy.mockResolvedValue(person);

      astralFilesService.postFileFromS3
        .mockResolvedValueOnce({ data: { files: [{ id: 'passport-astral-id' }] } } as any)
        .mockResolvedValueOnce({ data: { files: [{ id: 'app-astral-id' }] } } as any)
        .mockResolvedValueOnce({ data: { files: [{ id: 'consent-astral-id' }] } } as any);

      const eventId = randomUUID();
      const created = new Date();
      astralEventsService.publishEvent.mockResolvedValue({ id: eventId, created } as any);

      const savedRequest = makeEntity(NqesRegisterRequestEntity, { eventId, personId, spaceId });
      issueRequestsRepo.create.mockReturnValue(savedRequest);
      issueRequestsRepo.save.mockResolvedValue(savedRequest);

      const result = await service.issueRequest(spaceId, personId, 'PERSONAL' as any);

      expect(issueRequestsRepo.create).toHaveBeenCalledWith({
        eventId,
        personId,
        spaceId,
        completed: false,
        identificationType: NqesIssueIdentificationType['PERSONAL'],
        createdAt: created,
      });
      expect(issueRequestsRepo.save).toHaveBeenCalledWith(savedRequest);
      expect(result).toBe(savedRequest);
    });
  });

  describe('[issueCandidateRequest]: выпуск УНЭП для кандидата', () => {
    const spaceId = randomUUID();
    const candidateId = randomUUID();

    it('Должен выбросить BadRequestException, если кандидат не найден', async () => {
      candidateRepo.findOneBy.mockResolvedValue(null);

      await expect(
        service.issueCandidateRequest(spaceId, candidateId, 'PERSONAL' as any),
      ).rejects.toThrow(new BadRequestException(NqesErrors.CANDIDATE_NOT_FOUND));
    });

    it('Должен выбросить BadRequestException, если к кандидату не прикреплено заявление на выпуск УНЭП', async () => {
      candidateRepo.findOneBy.mockResolvedValue(
        makeEntity(CandidateEntity, { nqesApplicationFileId: null }),
      );

      await expect(
        service.issueCandidateRequest(spaceId, candidateId, 'PERSONAL' as any),
      ).rejects.toThrow(
        new BadRequestException(NqesErrors.NQES_APPLICATION_NOT_ATTACHED_CANDIDATE),
      );
    });

    it('Должен выбросить BadRequestException, если к кандидату не прикреплен скан паспорта', async () => {
      candidateRepo.findOneBy.mockResolvedValue(
        makeEntity(CandidateEntity, {
          nqesApplicationFileId: randomUUID(),
          passportScanFileId: null,
        }),
      );

      await expect(
        service.issueCandidateRequest(spaceId, candidateId, 'PERSONAL' as any),
      ).rejects.toThrow(new BadRequestException(NqesErrors.PASSPORT_SCAN_NOT_ATTACHED_CANDIDATE));
    });

    it('Должен выбросить BadRequestException, если к кандидату не прикреплен скан согласия на обработку ПДн', async () => {
      candidateRepo.findOneBy.mockResolvedValue(
        makeEntity(CandidateEntity, {
          nqesApplicationFileId: randomUUID(),
          passportScanFileId: randomUUID(),
          consentPdnFileId: null,
        }),
      );

      await expect(
        service.issueCandidateRequest(spaceId, candidateId, 'PERSONAL' as any),
      ).rejects.toThrow(new BadRequestException(NqesErrors.CONSENT_PDN_NOT_ATTACHED_CANDIDATE));
    });

    it('Должен выбросить BadRequestException, если запрос уже существует и нет ошибок', async () => {
      const eventId = randomUUID();
      candidateRepo.findOneBy.mockResolvedValue(
        makeEntity(CandidateEntity, {
          nqesApplicationFileId: randomUUID(),
          passportScanFileId: randomUUID(),
          consentPdnFileId: randomUUID(),
        }),
      );
      issueRequestsRepo.findOne.mockResolvedValue(
        makeEntity(NqesRegisterRequestEntity, { checkErrors: null, clientError: null }),
      );

      await expect(
        service.issueCandidateRequest(spaceId, candidateId, 'PERSONAL' as any, false, eventId),
      ).rejects.toThrow(new BadRequestException(NqesErrors.ISSUE_REQUEST_ALREADY_EXISTS));
    });

    it('Должен создать и сохранить запрос на выпуск УНЭП для кандидата с правильными данными', async () => {
      const candidate = makeEntity(CandidateEntity, {
        id: candidateId,
        spaceId,
        nqesApplicationFileId: randomUUID(),
        passportScanFileId: randomUUID(),
        consentPdnFileId: randomUUID(),
        firstName: 'Иван',
        lastName: 'Иванов',
        passportIssuer: 'УФМС',
        snils: '12345678901',
        passportIssueDate: '2010-01-01' as any,
        birthDate: '1990-01-01' as any,
        passportDepartmentCode: '770-001',
        passportSeries: '1234',
        passportNumber: '567890',
        inn: '123456789012',
        birthPlace: 'Москва',
      });
      candidateRepo.findOneBy.mockResolvedValue(candidate);

      astralFilesService.postFileFromS3
        .mockResolvedValueOnce({ data: { files: [{ id: 'passport-astral-id' }] } } as any)
        .mockResolvedValueOnce({ data: { files: [{ id: 'app-astral-id' }] } } as any)
        .mockResolvedValueOnce({ data: { files: [{ id: 'consent-astral-id' }] } } as any);

      const eventId = randomUUID();
      const created = new Date();
      astralEventsService.publishEvent.mockResolvedValue({ id: eventId, created } as any);

      const savedRequest = makeEntity(NqesRegisterRequestEntity, { eventId, candidateId, spaceId });
      issueRequestsRepo.create.mockReturnValue(savedRequest);
      issueRequestsRepo.save.mockResolvedValue(savedRequest);

      const result = await service.issueCandidateRequest(spaceId, candidateId, 'PERSONAL' as any);

      expect(issueRequestsRepo.save).toHaveBeenCalledWith(savedRequest);
      expect(result).toBe(savedRequest);
    });
  });

  describe('[getCertificateById]: получение сертификата по id', () => {
    const spaceId = randomUUID();

    it('Должен выбросить NotFoundException, если сертификат не найден', async () => {
      certificatesRepo.findOneBy.mockResolvedValue(null);

      await expect(service.getCertificateById(spaceId, randomUUID())).rejects.toThrow(
        new NotFoundException(NqesErrors.CERTIFICATE_NOT_FOUND),
      );
    });

    it('Должен вернуть сертификат, если он найден', async () => {
      const cert = makeEntity(NqesCertificateEntity, { spaceId });
      certificatesRepo.findOneBy.mockResolvedValue(cert);

      const result = await service.getCertificateById(spaceId, cert.id);

      expect(result).toBe(cert);
    });
  });

  describe('[getSignProcessInfo]: получение информации о процессе подписания', () => {
    const spaceId = randomUUID();

    it('Должен выбросить NotFoundException, если процесс подписания не найден', async () => {
      em.findOneBy.mockResolvedValue(null);

      await expect(service.getSignProcessInfo(spaceId, randomUUID())).rejects.toThrow(
        new NotFoundException(NqesErrors.SIGN_PROCESS_NOT_FOUND),
      );
    });

    it('Должен вернуть процесс подписания, если он найден', async () => {
      const process = makeEntity(NqesSignProcessEntity, {
        spaceId,
        status: NqesSignProcessStatus.REQUESTING_TOKEN,
      });
      em.findOneBy.mockResolvedValue(process);

      const result = await service.getSignProcessInfo(spaceId, process.id);

      expect(result).toBe(process);
    });
  });

  describe('[activateToken]: активация токена', () => {
    const spaceId = randomUUID();
    const processId = randomUUID();
    const dto: any = { code: '123456', documentId: randomUUID(), isApplication: false };

    it('Должен выбросить NotFoundException, если процесс подписания не найден', async () => {
      em.findOneBy.mockResolvedValue(null);

      await expect(service.activateToken(spaceId, processId, dto)).rejects.toThrow(
        new NotFoundException(NqesErrors.SIGN_PROCESS_NOT_FOUND),
      );
    });

    it('Должен выбросить BadRequestException, если токен ещё не получен', async () => {
      em.findOneBy.mockResolvedValue(
        makeEntity(NqesSignProcessEntity, { token: null, getTokenResponseId: null }),
      );

      await expect(service.activateToken(spaceId, processId, dto)).rejects.toThrow(
        new BadRequestException(NqesErrors.TOKEN_NOT_RECEIVED),
      );
    });

    it('Должен сохранить процесс с documentId при обычном документе', async () => {
      const documentId = randomUUID();
      const process = makeEntity(NqesSignProcessEntity, {
        token: 'tok',
        getTokenResponseId: randomUUID(),
      });
      em.findOneBy.mockResolvedValue(process);

      const eventId = randomUUID();
      astralEventsService.publishEvent.mockResolvedValue({ id: eventId } as any);
      em.save.mockResolvedValue(process);

      await service.activateToken(spaceId, processId, {
        code: '123456',
        documentId,
        isApplication: false,
        isStatement: false,
      } as any);

      expect(process.applicationId).toBeUndefined();
      expect(process.statementId).toBeUndefined();

      expect(em.save).toHaveBeenCalledWith({
        ...process,
        activateTokenRequestId: eventId,
        status: NqesSignProcessStatus.ACTIVATING_TOKEN,
        documentId,
      });
    });

    it('Должен сохранить процесс с applicationId при заявлении', async () => {
      const documentId = randomUUID();
      const process = makeEntity(NqesSignProcessEntity, {
        token: 'tok',
        getTokenResponseId: randomUUID(),
      });
      em.findOneBy.mockResolvedValue(process);

      const eventId = randomUUID();
      astralEventsService.publishEvent.mockResolvedValue({ id: eventId } as any);
      em.save.mockResolvedValue(process);

      await service.activateToken(spaceId, processId, {
        code: '123456',
        documentId,
        isApplication: true,
        isStatement: false,
      } as any);

      expect(process.documentId).toBeUndefined();
      expect(process.statementId).toBeUndefined();

      expect(em.save).toHaveBeenCalledWith({
        ...process,
        activateTokenRequestId: eventId,
        status: NqesSignProcessStatus.ACTIVATING_TOKEN,
        applicationId: documentId,
      });
    });

    it('Должен сохранить процесс с statementId при запросе справки', async () => {
      const documentId = randomUUID();
      const process = makeEntity(NqesSignProcessEntity, {
        token: 'tok',
        getTokenResponseId: randomUUID(),
      });
      em.findOneBy.mockResolvedValue(process);

      const eventId = randomUUID();
      astralEventsService.publishEvent.mockResolvedValue({ id: eventId } as any);
      em.save.mockResolvedValue(process);

      await service.activateToken(spaceId, processId, {
        code: '123456',
        documentId,
        isApplication: false,
        isStatement: true,
      } as any);

      expect(process.documentId).toBeUndefined();
      expect(process.applicationId).toBeUndefined();

      expect(em.save).toHaveBeenCalledWith({
        ...process,
        activateTokenRequestId: eventId,
        status: NqesSignProcessStatus.ACTIVATING_TOKEN,
        statementId: documentId,
      });
    });
  });

  describe('[requestTokenAndStartSignProcess]: запрос токена и начало процесса подписания', () => {
    const spaceId = randomUUID();

    it('Должен выбросить BadRequestException, если сертификат не существует', async () => {
      certificatesRepo.findOneBy.mockResolvedValue(null);

      await expect(service.requestTokenAndStartSignProcess(spaceId, randomUUID())).rejects.toThrow(
        new BadRequestException(NqesErrors.CERTIFICATE_NOT_EXISTS),
      );
    });

    it('Должен создать процесс подписания и сохранить с правильными данными', async () => {
      const certificateId = randomUUID();
      const cert = makeEntity(NqesCertificateEntity, { id: certificateId, spaceId });
      certificatesRepo.findOneBy.mockResolvedValue(cert);

      const eventId = randomUUID();
      astralEventsService.publishEvent.mockResolvedValue({ id: eventId } as any);

      const process = makeEntity(NqesSignProcessEntity, {
        spaceId,
        certificateId,
        getTokenRequestId: eventId,
        status: NqesSignProcessStatus.REQUESTING_TOKEN,
      });
      (em.create as jest.Mock).mockReturnValue(process);
      em.save.mockResolvedValue(process);

      const result = await service.requestTokenAndStartSignProcess(spaceId, certificateId);

      expect(em.save).toHaveBeenCalledWith(process);
      expect(result).toBe(process);
    });
  });

  describe('[setIssueRequestCheckStatus]: установка статуса проверки запроса', () => {
    it('Должен обновить checkStatus и checkErrors и сохранить запрос', async () => {
      const eventId = randomUUID();
      const req = makeEntity(NqesRegisterRequestEntity, { eventId, checkErrors: null });
      issueRequestsRepo.findOneBy.mockResolvedValue(req);
      issueRequestsRepo.save.mockResolvedValue(req);

      const result = await service.setIssueRequestCheckStatus(
        eventId,
        RegisterNqesRequestCheckStatus.SUCCESS,
        'some-error',
      );

      expect(req.checkStatus).toBe(RegisterNqesRequestCheckStatus.SUCCESS);
      expect(req.checkErrors).toBe('some-error');
      expect(issueRequestsRepo.save).toHaveBeenCalledWith(req);
      expect(result).toBe(true);
    });

    it('Должен вернуть false, если запрос не найден', async () => {
      issueRequestsRepo.findOneBy.mockResolvedValue(null);

      const result = await service.setIssueRequestCheckStatus(
        randomUUID(),
        RegisterNqesRequestCheckStatus.SUCCESS,
      );

      expect(issueRequestsRepo.save).not.toHaveBeenCalled();
      expect(result).toBe(false);
    });
  });

  describe('[setEpguIdentificationPassedAt]: установка времени начала идентификации через ЕПГУ', () => {
    it('Должен установить epguIdentificationStartedAt и сохранить запрос', async () => {
      const eventId = randomUUID();
      const req = makeEntity(NqesRegisterRequestEntity, {
        eventId,
        epguIdentificationStartedAt: null,
      });
      issueRequestsRepo.findOneBy.mockResolvedValue(req);
      issueRequestsRepo.save.mockResolvedValue(req);

      const result = await service.setEpguIdentificationPassedAt(eventId);

      expect(req.epguIdentificationStartedAt).toBeInstanceOf(Date);
      expect(issueRequestsRepo.save).toHaveBeenCalledWith(req);
      expect(result).toBe(true);
    });

    it('Должен вернуть false, если запрос не найден', async () => {
      issueRequestsRepo.findOneBy.mockResolvedValue(null);

      const result = await service.setEpguIdentificationPassedAt(randomUUID());

      expect(issueRequestsRepo.save).not.toHaveBeenCalled();
      expect(result).toBe(false);
    });
  });

  describe('[setIssueRequestError]: запись ошибки выпуска УНЭП', () => {
    it('Должен установить clientError, clientErrorDetail, checkStatus и сохранить запрос', async () => {
      const eventId = randomUUID();
      const req = makeEntity(NqesRegisterRequestEntity, {
        eventId,
        checkStatus: null,
        clientError: null,
        clientErrorDetail: null,
      });
      issueRequestsRepo.findOneBy.mockResolvedValue(req);
      issueRequestsRepo.save.mockResolvedValue(req);

      const result = await service.setIssueRequestError(eventId, 'ERR_CODE', 'detail text');

      expect(req.checkStatus).toBe(RegisterNqesRequestCheckStatus.FAILURE);
      expect(req.clientError).toBe('ERR_CODE');
      expect(req.clientErrorDetail).toBe('detail text');
      expect(issueRequestsRepo.save).toHaveBeenCalledWith(req);
      expect(result).toBe(true);
    });

    it('Должен вернуть false, если запрос не найден', async () => {
      issueRequestsRepo.findOneBy.mockResolvedValue(null);

      const result = await service.setIssueRequestError(randomUUID(), 'ERR', 'detail');

      expect(issueRequestsRepo.save).not.toHaveBeenCalled();
      expect(result).toBe(false);
    });
  });

  describe('[setSignProcessToken]: установка токена процесса подписания', () => {
    it('Должен вернуть false, если нет parent или ИдСертификата', async () => {
      const result = await service.setSignProcessToken({ parent: null, data: {} } as any);

      expect(result).toBe(false);
    });

    it('Должен вернуть false, если процесс не найден', async () => {
      em.findOneBy.mockResolvedValue(null);

      const result = await service.setSignProcessToken({
        parent: randomUUID(),
        data: { ИдСертификата: randomUUID() },
      } as any);

      expect(result).toBe(false);
    });

    it('Должен обновить токен, getTokenResponseId, статус и сохранить процесс', async () => {
      const process = makeEntity(NqesSignProcessEntity, {
        status: NqesSignProcessStatus.REQUESTING_TOKEN,
      });
      em.findOneBy.mockResolvedValue(process);
      em.save.mockResolvedValue(process);

      const event = {
        id: randomUUID(),
        parent: randomUUID(),
        data: { ИдСертификата: randomUUID(), Токен: 'token-value' },
      } as any;

      const result = await service.setSignProcessToken(event);

      expect(process.token).toBe('token-value');
      expect(process.getTokenResponseId).toBe(event.id);
      expect(process.status).toBe(NqesSignProcessStatus.TOKEN_RECEIVED);
      expect(em.save).toHaveBeenCalledWith(process);
      expect(result).toBe(true);
    });
  });

  describe('[handleTokenActivationError]: обработка ошибки активации токена', () => {
    it('Должен вернуть false, если нет parent', async () => {
      const result = await service.handleTokenActivationError({ parent: null } as any);

      expect(result).toBe(false);
    });

    it('Должен вернуть false, если процесс не найден', async () => {
      em.findOneBy.mockResolvedValue(null);

      const result = await service.handleTokenActivationError({
        parent: randomUUID(),
        data: {},
      } as any);

      expect(result).toBe(false);
    });

    it('Должен обновить ошибку, статус и сохранить процесс', async () => {
      const process = makeEntity(NqesSignProcessEntity, {
        status: NqesSignProcessStatus.ACTIVATING_TOKEN,
      });
      em.findOneBy.mockResolvedValue(process);
      em.save.mockResolvedValue(process);

      const event = {
        parent: randomUUID(),
        data: { title: 'Ошибка активации токена' },
      } as any;

      const result = await service.handleTokenActivationError(event);

      expect(process.error).toBe('Ошибка активации токена');
      expect(process.status).toBe(NqesSignProcessStatus.ACTIVATING_TOKEN_ERROR);
      expect(em.save).toHaveBeenCalledWith(process);
      expect(result).toBe(true);
    });
  });

  describe('[requestFileSigning]: отправка файла на подписание', () => {
    const makeEvent = (overrides: any = {}) => ({
      parent: randomUUID(),
      data: { Токен: 'token-value', ...overrides.data },
      ...overrides,
    });

    const makeProcess = (overrides: any = {}) =>
      makeEntity(NqesSignProcessEntity, {
        token: 'token-value',
        certificateId: randomUUID(),
        documentId: randomUUID(),
        ...overrides,
      });

    it('Должен вернуть false, если нет parent', async () => {
      const result = await service.requestFileSigning({
        parent: null,
        data: { Токен: 'tok' },
      } as any);

      expect(result).toBe(false);
    });

    it('Должен вернуть false, если нет токена', async () => {
      const result = await service.requestFileSigning({ parent: randomUUID(), data: {} } as any);

      expect(result).toBe(false);
    });

    it('Должен вернуть false, если процесс не найден', async () => {
      em.findOneBy.mockResolvedValue(null);

      const result = await service.requestFileSigning(makeEvent() as any);

      expect(result).toBe(false);
    });

    it('Должен вернуть false, если у процесса нет certificateId или token', async () => {
      em.findOneBy.mockResolvedValue(
        makeEntity(NqesSignProcessEntity, { certificateId: undefined, token: undefined }),
      );

      const result = await service.requestFileSigning(makeEvent() as any);

      expect(result).toBe(false);
    });

    it('Должен сохранить статус SIGNING_FILE и activateTokenResponseId первым вызовом save', async () => {
      const event = makeEvent();
      const process = makeProcess();
      em.findOneBy.mockResolvedValue(process);
      em.save.mockResolvedValueOnce(process);
      em.findOne.mockResolvedValue(null); // getFileIdToSign returns false → early return

      await service.requestFileSigning(event as any);

      expect(em.save).toHaveBeenCalledWith(
        expect.objectContaining({
          activateTokenResponseId: event.parent,
          status: NqesSignProcessStatus.SIGNING_FILE,
        }),
      );
    });

    it('Должен сохранить ошибку и выбросить исключение, если файл не загрузился в астрал', async () => {
      const event = makeEvent();
      const fileIdToSign = randomUUID();
      const process = makeProcess();
      em.findOneBy.mockResolvedValue(process);
      em.save.mockResolvedValueOnce(process).mockResolvedValueOnce(process);
      em.findOne.mockResolvedValue({ originalFileId: fileIdToSign } as any);
      astralFilesService.postFileFromS3.mockResolvedValueOnce({ data: {} } as any); // no 'files' key

      await expect(service.requestFileSigning(event as any)).rejects.toThrow(
        new InternalServerErrorException(NqesErrors.FILE_UPLOAD_TO_SIGN_ERROR),
      );

      expect(em.save).toHaveBeenCalledWith(
        expect.objectContaining({
          status: NqesSignProcessStatus.SIGN_FILE_ERROR,
          error: NqesErrors.FILE_UPLOAD_TO_SIGN_ERROR,
        }),
      );
    });

    it('Должен сохранить ошибку и выбросить исключение, если событие на подписание не опубликовано', async () => {
      const event = makeEvent();
      const fileIdToSign = randomUUID();
      const process = makeProcess();
      em.findOneBy.mockResolvedValue(process);
      em.save.mockResolvedValueOnce(process).mockResolvedValueOnce(process);
      em.findOne.mockResolvedValue({ originalFileId: fileIdToSign } as any);
      astralFilesService.postFileFromS3.mockResolvedValueOnce({
        data: { files: [{ id: 'astral-file-id' }] },
      } as any);
      astralEventsService.publishEvent.mockResolvedValueOnce(null as any);

      await expect(service.requestFileSigning(event as any)).rejects.toThrow(
        new InternalServerErrorException(NqesErrors.SIGN_FILE_EVENT_FAILED),
      );

      expect(em.save).toHaveBeenCalledWith(
        expect.objectContaining({
          status: NqesSignProcessStatus.SIGN_FILE_ERROR,
          error: NqesErrors.SIGN_FILE_EVENT_FAILED,
        }),
      );
    });

    it('Должен сохранить signingFileId и signFileRequestId при успехе', async () => {
      const event = makeEvent();
      const fileIdToSign = randomUUID();
      const signEventId = randomUUID();
      const process = makeProcess();
      em.findOneBy.mockResolvedValue(process);
      em.save.mockResolvedValueOnce(process).mockResolvedValueOnce(process);
      em.findOne.mockResolvedValue({ originalFileId: fileIdToSign } as any);
      astralFilesService.postFileFromS3.mockResolvedValueOnce({
        data: { files: [{ id: 'astral-file-id' }] },
      } as any);
      astralEventsService.publishEvent.mockResolvedValueOnce({ id: signEventId } as any);

      const result = await service.requestFileSigning(event as any);

      expect(em.save).toHaveBeenLastCalledWith(
        expect.objectContaining({
          signingFileId: fileIdToSign,
          signFileRequestId: signEventId,
        }),
      );
      expect(result).toBe(true);
    });
  });

  describe('[handleSignFileResponse]: обработка ответа на подписание файла', () => {
    const makeEvent = (dataOverrides: Record<string, any> = {}) => ({
      id: randomUUID(),
      parent: randomUUID(),
      data: { ФайлПодписи: 'astral-sig-id', ...dataOverrides },
    });

    it('Должен вернуть false, если нет parent', async () => {
      const result = await service.handleSignFileResponse({
        parent: null,
        data: { ФайлПодписи: 'x' },
        id: 'e1',
      } as any);

      expect(result).toBe(false);
    });

    it('Должен вернуть false, если нет ФайлПодписи', async () => {
      const result = await service.handleSignFileResponse({
        parent: 'p',
        data: {},
        id: 'e1',
      } as any);

      expect(result).toBe(false);
    });

    it('Должен вернуть false, если процесс не найден', async () => {
      em.findOneBy.mockResolvedValue(null);

      const result = await service.handleSignFileResponse(makeEvent() as any);

      expect(result).toBe(false);
    });

    it('Должен вернуть false, если у процесса нет certificateId или signingFileId', async () => {
      em.findOneBy.mockResolvedValue(
        makeEntity(NqesSignProcessEntity, { certificateId: undefined, signingFileId: undefined }),
      );

      const result = await service.handleSignFileResponse(makeEvent() as any);

      expect(result).toBe(false);
    });

    it('Должен вернуть false, если сертификат не найден', async () => {
      em.findOneBy.mockResolvedValue(
        makeEntity(NqesSignProcessEntity, {
          certificateId: randomUUID(),
          signingFileId: randomUUID(),
        }),
      );
      em.findOne.mockResolvedValue(null);

      const result = await service.handleSignFileResponse(makeEvent() as any);

      expect(result).toBe(false);
    });

    it('Должен вернуть false, если у сертификата нет пользователя', async () => {
      em.findOneBy.mockResolvedValue(
        makeEntity(NqesSignProcessEntity, {
          certificateId: randomUUID(),
          signingFileId: randomUUID(),
        }),
      );
      em.findOne.mockResolvedValue(
        makeEntity(NqesCertificateEntity, {
          person: { user: null } as any,
          candidate: null as any,
        }),
      );

      const result = await service.handleSignFileResponse(makeEvent() as any);

      expect(result).toBe(false);
    });

    it('Должен вызвать em.create с правильными полями подписи и сохранить её', async () => {
      const spaceId = randomUUID();
      const signingFileId = randomUUID();
      const documentId = randomUUID();
      const signatureFileId = randomUUID();
      const printFormFileId = randomUUID();
      const signedAt = new Date();

      const process = makeEntity(NqesSignProcessEntity, {
        spaceId,
        signingFileId,
        documentId,
        certificateId: randomUUID(),
      });

      const person = {
        id: randomUUID(),
        firstName: 'Иван',
        lastName: 'Иванов',
        patronymic: 'Иванович',
        user: { id: randomUUID() },
        employees: [],
      };

      const certificate = makeEntity(NqesCertificateEntity, {
        personId: person.id,
        thumbprint: 'thumbprint-value',
        validFrom: new Date('2024-01-01'),
        validTo: new Date('2025-01-01'),
        person: person as any,
        candidate: null as any,
      });

      const document = makeEntity(DocumentEntity, { id: documentId, spaceId, printFormFileId });
      const signature = makeEntity(NqesSignatureEntity, {});

      em.findOneBy.mockResolvedValue(process);
      em.findOne.mockResolvedValue(certificate);
      (em.transaction as jest.Mock).mockImplementation(async (cb: any) => cb(em));
      (em.create as jest.Mock).mockReturnValue(signature);
      em.save.mockResolvedValue({});

      astralFilesService.getFileById.mockResolvedValue(Buffer.from('sig') as any);
      astralFilesService.getFileMeta.mockResolvedValue({
        file: { mime: 'application/pgp-signature', created: signedAt },
      } as any);
      (service as any).filesService.uploadFileAsBuffer.mockResolvedValue({ id: signatureFileId });
      (service as any).documentsService.findById.mockResolvedValue(document);
      (service as any).documentsService.getSignatures.mockResolvedValue([]);
      (service as any).legalService.generateWredcDataXMLAndSave.mockResolvedValue(undefined);
      (service as any).routesService.handleCurrentStage.mockResolvedValue(undefined);
      (service as any).pdfService.updateSignaturesPage.mockResolvedValue(printFormFileId);

      const event = makeEvent();
      await service.handleSignFileResponse(event as any);

      expect(em.create).toHaveBeenCalledWith(
        NqesSignatureEntity,
        expect.objectContaining({
          userId: person.user.id,
          personId: certificate.personId,
          thumbprint: certificate.thumbprint,
          documentId: process.documentId,
          validFrom: certificate.validFrom,
          validTo: certificate.validTo,
          signedFileId: process.signingFileId,
        }),
      );
      expect(signature.signatureFileId).toBe(signatureFileId);
      expect((signature as any).signedAt).toBe(signedAt);
      expect(em.save).toHaveBeenCalledWith(signature);
    });

    it('Должен сохранить файл подписи с правильными аргументами', async () => {
      const spaceId = randomUUID();
      const signatureBuffer = Buffer.from('sig-content');
      const printFormFileId = randomUUID();

      const process = makeEntity(NqesSignProcessEntity, {
        spaceId,
        signingFileId: randomUUID(),
        documentId: randomUUID(),
        certificateId: randomUUID(),
      });

      const person = {
        id: randomUUID(),
        firstName: 'Анна',
        lastName: 'Петрова',
        patronymic: 'Сергеевна',
        user: { id: randomUUID() },
        employees: [],
      };

      const certificate = makeEntity(NqesCertificateEntity, {
        person: person as any,
        candidate: null as any,
      });

      const document = makeEntity(DocumentEntity, { printFormFileId });

      em.findOneBy.mockResolvedValue(process);
      em.findOne.mockResolvedValue(certificate);
      (em.transaction as jest.Mock).mockImplementation(async (cb: any) => cb(em));
      (em.create as jest.Mock).mockReturnValue(makeEntity(NqesSignatureEntity, {}));
      em.save.mockResolvedValue({});

      astralFilesService.getFileById.mockResolvedValue(signatureBuffer as any);
      astralFilesService.getFileMeta.mockResolvedValue({
        file: { mime: 'application/pgp-signature', created: new Date() },
      } as any);
      (service as any).filesService.uploadFileAsBuffer.mockResolvedValue({ id: randomUUID() });
      (service as any).documentsService.findById.mockResolvedValue(document);
      (service as any).documentsService.getSignatures.mockResolvedValue([]);
      (service as any).legalService.generateWredcDataXMLAndSave.mockResolvedValue(undefined);
      (service as any).routesService.handleCurrentStage.mockResolvedValue(undefined);
      (service as any).pdfService.updateSignaturesPage.mockResolvedValue(printFormFileId);

      const event = makeEvent();
      await service.handleSignFileResponse(event as any);

      expect((service as any).filesService.uploadFileAsBuffer).toHaveBeenCalledWith(
        signatureBuffer,
        expect.stringMatching(/\.p7s$/),
        'application/pgp-signature',
        em,
      );
    });

    it('Должен завершить процесс с COMPLETED и signFileResponseId', async () => {
      const spaceId = randomUUID();
      const printFormFileId = randomUUID();

      const process = makeEntity(NqesSignProcessEntity, {
        spaceId,
        signingFileId: randomUUID(),
        documentId: randomUUID(),
        certificateId: randomUUID(),
      });

      const person = {
        id: randomUUID(),
        firstName: 'Иван',
        lastName: 'Иванов',
        patronymic: null,
        user: { id: randomUUID() },
        employees: [],
      };

      const certificate = makeEntity(NqesCertificateEntity, {
        person: person as any,
        candidate: null as any,
      });

      const document = makeEntity(DocumentEntity, { printFormFileId });

      em.findOneBy.mockResolvedValue(process);
      em.findOne.mockResolvedValue(certificate);
      (em.transaction as jest.Mock).mockImplementation(async (cb: any) => cb(em));
      (em.create as jest.Mock).mockReturnValue(makeEntity(NqesSignatureEntity, {}));
      em.save.mockResolvedValue({});

      astralFilesService.getFileById.mockResolvedValue(Buffer.from('sig') as any);
      astralFilesService.getFileMeta.mockResolvedValue({
        file: { mime: 'application/pgp-signature', created: new Date() },
      } as any);
      (service as any).filesService.uploadFileAsBuffer.mockResolvedValue({ id: randomUUID() });
      (service as any).documentsService.findById.mockResolvedValue(document);
      (service as any).documentsService.getSignatures.mockResolvedValue([]);
      (service as any).legalService.generateWredcDataXMLAndSave.mockResolvedValue(undefined);
      (service as any).routesService.handleCurrentStage.mockResolvedValue(undefined);
      (service as any).pdfService.updateSignaturesPage.mockResolvedValue(printFormFileId);

      const event = makeEvent();
      const result = await service.handleSignFileResponse(event as any);

      expect(em.save).toHaveBeenCalledWith(
        expect.objectContaining({
          status: NqesSignProcessStatus.COMPLETED,
          signFileResponseId: event.parent,
        }),
      );
      expect(result).toBe(true);
    });

    it('Должен передать hiringCandidateId при подписании кандидатом', async () => {
      const spaceId = randomUUID();
      const printFormFileId = randomUUID();

      const process = makeEntity(NqesSignProcessEntity, {
        spaceId,
        signingFileId: randomUUID(),
        documentId: randomUUID(),
        certificateId: randomUUID(),
      });

      const candidate = makeEntity(CandidateEntity, {
        firstName: 'Пётр',
        lastName: 'Сидоров',
        patronymic: null,
        user: { id: randomUUID() } as any,
      });

      const certificate = makeEntity(NqesCertificateEntity, {
        candidateId: candidate.id,
        person: null as any,
        candidate: candidate as any,
      });

      const document = makeEntity(DocumentEntity, { printFormFileId });

      em.findOneBy.mockResolvedValue(process);
      em.findOne.mockResolvedValue(certificate);
      (em.transaction as jest.Mock).mockImplementation(async (cb: any) => cb(em));
      (em.create as jest.Mock).mockReturnValue(makeEntity(NqesSignatureEntity, {}));
      em.save.mockResolvedValue({});

      astralFilesService.getFileById.mockResolvedValue(Buffer.from('sig') as any);
      astralFilesService.getFileMeta.mockResolvedValue({
        file: { mime: 'application/pgp-signature', created: new Date() },
      } as any);
      (service as any).filesService.uploadFileAsBuffer.mockResolvedValue({ id: randomUUID() });
      (service as any).documentsService.findById.mockResolvedValue(document);
      (service as any).documentsService.getSignatures.mockResolvedValue([]);
      (service as any).legalService.generateWredcDataXMLAndSave.mockResolvedValue(undefined);
      (service as any).routesService.handleCurrentStage.mockResolvedValue(undefined);
      (service as any).pdfService.updateSignaturesPage.mockResolvedValue(printFormFileId);

      const event = makeEvent();
      await service.handleSignFileResponse(event as any);

      expect(em.create).toHaveBeenCalledWith(
        NqesSignatureEntity,
        expect.objectContaining({
          hiringCandidateId: certificate.candidateId,
        }),
      );
    });
  });

  describe('[completeIssueRequest]: завершение запроса на выпуск УНЭП', () => {
    const eventId = randomUUID();

    it('Должен вернуть false, если запрос не найден', async () => {
      (em.transaction as jest.Mock).mockImplementation(async (cb: any) => cb(em));
      em.findOne.mockResolvedValue(null);

      const result = await service.completeIssueRequest(eventId);

      expect(result).toBe(false);
      expect(em.save).not.toHaveBeenCalled();
    });

    it('Должен сохранить запрос с completed: true', async () => {
      (em.transaction as jest.Mock).mockImplementation(async (cb: any) => cb(em));
      const req = makeEntity(NqesRegisterRequestEntity, {
        eventId,
        completed: false,
        certificates: [],
      });
      em.findOne.mockResolvedValue(req);
      em.save.mockResolvedValue({});

      await service.completeIssueRequest(eventId);

      expect(req.completed).toBe(true);
      expect(em.save).toHaveBeenCalledWith(req);
    });

    it('Должен выбросить InternalServerErrorException, если сертификаты не загружены', async () => {
      (em.transaction as jest.Mock).mockImplementation(async (cb: any) => cb(em));
      const req = makeEntity(NqesRegisterRequestEntity, {
        eventId,
        completed: false,
        certificates: null as any,
      });
      em.findOne.mockResolvedValue(req);
      em.save.mockResolvedValue({});

      await expect(service.completeIssueRequest(eventId)).rejects.toThrow(
        new InternalServerErrorException(NqesErrors.CERTIFICATES_LOAD_FAILED),
      );
    });

    it('Должен сохранить сертификат с sendPrintFormRequired: false, если он был true', async () => {
      (em.transaction as jest.Mock).mockImplementation(async (cb: any) => cb(em));
      const cert = makeEntity(NqesCertificateEntity, { sendPrintFormRequired: true });
      const req = makeEntity(NqesRegisterRequestEntity, {
        eventId,
        completed: false,
        certificates: [cert],
      });
      em.findOne.mockResolvedValue(req);
      em.save.mockResolvedValue({});

      await service.completeIssueRequest(eventId);

      expect(cert.sendPrintFormRequired).toBe(false);
      expect(em.save).toHaveBeenCalledWith(cert);
    });

    it('Не должен сохранять сертификат, если sendPrintFormRequired уже false', async () => {
      (em.transaction as jest.Mock).mockImplementation(async (cb: any) => cb(em));
      const cert = makeEntity(NqesCertificateEntity, { sendPrintFormRequired: false });
      const req = makeEntity(NqesRegisterRequestEntity, {
        eventId,
        completed: false,
        certificates: [cert],
      });
      em.findOne.mockResolvedValue(req);
      em.save.mockResolvedValue({});

      await service.completeIssueRequest(eventId);

      expect(em.save).not.toHaveBeenCalledWith(cert);
    });

    it('Должен вернуть true при успешном завершении', async () => {
      (em.transaction as jest.Mock).mockImplementation(async (cb: any) => cb(em));
      const req = makeEntity(NqesRegisterRequestEntity, {
        eventId,
        completed: false,
        certificates: [],
      });
      em.findOne.mockResolvedValue(req);
      em.save.mockResolvedValue({});

      const result = await service.completeIssueRequest(eventId);

      expect(result).toBe(true);
    });
  });

  describe('[saveAbonentCerts]: сохранение сертификатов абонента', () => {
    const requestEventId = randomUUID();

    const makePayload = (overrides: any = {}) => ({
      ИдАбонента: 'abonent-id',
      ДатаОкончанияЛицензии: '2026-12-31',
      ВладельцыЭП: {
        'holder-id-1': {
          ФИО: { Фамилия: 'Иванов', Имя: 'Иван', Отчество: 'Иванович' },
          Сертификат: {
            Файл: 'cert-file-astral-id',
            ФайлПечатнойФормы: 'cert-print-astral-id',
            ИдСертификата: 'cert-id',
            Отпечаток: 'thumbprint-val',
            ДатаНачала: '2024-01-01',
            ДатаОкончания: '2025-01-01',
            ИдКлючаСубъекта: 'subject-key-id',
          },
          ТребуетсяОтправкаПечатнойФормы: false,
        },
      },
      ...overrides,
    });

    it('Должен выбросить InternalServerErrorException, если запрос не найден', async () => {
      (em.transaction as jest.Mock).mockImplementation(async (cb: any) => cb(em));
      em.findOne.mockResolvedValue(null);

      await expect(service.saveAbonentCerts(requestEventId, makePayload() as any)).rejects.toThrow(
        new InternalServerErrorException(NqesErrors.REGISTER_REQUEST_NOT_FOUND),
      );
    });

    it('Должен выбросить InternalServerErrorException, если отсутствует ключ ИдАбонента', async () => {
      (em.transaction as jest.Mock).mockImplementation(async (cb: any) => cb(em));
      const request = makeEntity(NqesRegisterRequestEntity, {
        person: makeEntity(PersonEntity, {}),
        candidate: null as any,
      });
      em.findOne.mockResolvedValue(request);

      await expect(
        service.saveAbonentCerts(requestEventId, { ВладельцыЭП: {} } as any),
      ).rejects.toThrow(new InternalServerErrorException(NqesErrors.ABONENT_ID_KEY_MISSING));
    });

    it('Должен выбросить InternalServerErrorException, если не загружен person или candidate', async () => {
      (em.transaction as jest.Mock).mockImplementation(async (cb: any) => cb(em));
      const request = makeEntity(NqesRegisterRequestEntity, {
        person: null as any,
        candidate: null as any,
      });
      em.findOne.mockResolvedValue(request);

      await expect(
        service.saveAbonentCerts(requestEventId, { ИдАбонента: 'abc' } as any),
      ).rejects.toThrow(new InternalServerErrorException(NqesErrors.PERSON_LOAD_FAILED));
    });

    it('Должен выбросить InternalServerErrorException, если отсутствует ключ ВладельцыЭП', async () => {
      (em.transaction as jest.Mock).mockImplementation(async (cb: any) => cb(em));
      const person = makeEntity(PersonEntity, {});
      const request = makeEntity(NqesRegisterRequestEntity, {
        person,
        candidate: null as any,
      });
      em.findOne.mockResolvedValue(request);
      em.save.mockResolvedValue({});

      await expect(
        service.saveAbonentCerts(requestEventId, {
          ИдАбонента: 'abc',
          ДатаОкончанияЛицензии: '2026',
        } as any),
      ).rejects.toThrow(new InternalServerErrorException(NqesErrors.EP_HOLDERS_KEY_MISSING));
    });

    it('Должен выбросить InternalServerErrorException, если список ВладельцыЭП пуст', async () => {
      (em.transaction as jest.Mock).mockImplementation(async (cb: any) => cb(em));
      const person = makeEntity(PersonEntity, {});
      const request = makeEntity(NqesRegisterRequestEntity, {
        person,
        candidate: null as any,
      });
      em.findOne.mockResolvedValue(request);
      em.save.mockResolvedValue({});

      await expect(
        service.saveAbonentCerts(requestEventId, {
          ИдАбонента: 'abc',
          ДатаОкончанияЛицензии: '2026',
          ВладельцыЭП: {},
        } as any),
      ).rejects.toThrow(new InternalServerErrorException(NqesErrors.EP_HOLDERS_EMPTY));
    });

    it('Должен сохранить запрос с createdAbonentId и физ. лицо с nqesAbonentId/nqesLicenseEndDate', async () => {
      (em.transaction as jest.Mock).mockImplementation(async (cb: any) => cb(em));
      const person = makeEntity(PersonEntity, {});
      const request = makeEntity(NqesRegisterRequestEntity, {
        eventId: requestEventId,
        person,
        candidate: null as any,
      });
      em.findOne.mockResolvedValue(request);
      em.save.mockResolvedValue({});
      astralFilesService.getFileById
        .mockResolvedValueOnce(Buffer.from('cert') as any)
        .mockResolvedValueOnce(Buffer.from('print') as any);
      (service as any).filesService.uploadFileAsBuffer
        .mockResolvedValueOnce({ id: 'cert-file-id' })
        .mockResolvedValueOnce({ id: 'print-file-id' });
      (em.create as jest.Mock).mockReturnValue(makeEntity(NqesCertificateEntity, {}));

      const payload = makePayload();
      await service.saveAbonentCerts(requestEventId, payload as any);

      expect(request.createdAbonentId).toBe('abonent-id');
      expect(em.save).toHaveBeenCalledWith(request);
      expect(person.nqesAbonentId).toBe('abonent-id');
      expect(person.nqesLicenseEndDate).toBe('2026-12-31');
      expect(em.save).toHaveBeenCalledWith(person);
    });

    it('Должен сохранить кандидата с nqesAbonentId/nqesLicenseEndDate', async () => {
      (em.transaction as jest.Mock).mockImplementation(async (cb: any) => cb(em));
      const candidate = makeEntity(CandidateEntity, {});
      const request = makeEntity(NqesRegisterRequestEntity, {
        eventId: requestEventId,
        person: null as any,
        candidate,
      });
      em.findOne.mockResolvedValue(request);
      em.save.mockResolvedValue({});
      astralFilesService.getFileById
        .mockResolvedValueOnce(Buffer.from('cert') as any)
        .mockResolvedValueOnce(Buffer.from('print') as any);
      (service as any).filesService.uploadFileAsBuffer
        .mockResolvedValueOnce({ id: 'cert-file-id' })
        .mockResolvedValueOnce({ id: 'print-file-id' });
      (em.create as jest.Mock).mockReturnValue(makeEntity(NqesCertificateEntity, {}));

      const payload = makePayload();
      await service.saveAbonentCerts(requestEventId, payload as any);

      expect(candidate.nqesAbonentId).toBe('abonent-id');
      expect(candidate.nqesLicenseEndDate).toBe('2026-12-31');
      expect(em.save).toHaveBeenCalledWith(candidate);
    });

    it('Должен вызвать em.create с правильными данными сертификата и сохранить его', async () => {
      (em.transaction as jest.Mock).mockImplementation(async (cb: any) => cb(em));
      const person = makeEntity(PersonEntity, { id: 'person-id' });
      const request = makeEntity(NqesRegisterRequestEntity, {
        eventId: requestEventId,
        spaceId: 'space-id',
        personId: 'person-id',
        candidateId: null,
        person,
        candidate: null as any,
      });
      em.findOne.mockResolvedValue(request);
      em.save.mockResolvedValue({});
      astralFilesService.getFileById
        .mockResolvedValueOnce(Buffer.from('cert') as any)
        .mockResolvedValueOnce(Buffer.from('print') as any);
      (service as any).filesService.uploadFileAsBuffer
        .mockResolvedValueOnce({ id: 'cert-file-id' })
        .mockResolvedValueOnce({ id: 'print-file-id' });
      const cert = makeEntity(NqesCertificateEntity, {});
      (em.create as jest.Mock).mockReturnValue(cert);

      await service.saveAbonentCerts(requestEventId, makePayload() as any);

      expect(em.create).toHaveBeenCalledWith(
        NqesCertificateEntity,
        expect.objectContaining({
          id: 'cert-id',
          personId: 'person-id',
          candidateId: null,
          spaceId: 'space-id',
          holderId: 'holder-id-1',
          holderFirstName: 'Иван',
          holderLastName: 'Иванов',
          holderPatronymic: 'Иванович',
          thumbprint: 'thumbprint-val',
          validFrom: '2024-01-01',
          validTo: '2025-01-01',
          subjectKeyId: 'subject-key-id',
          fileId: 'cert-file-id',
          printFormFileId: 'print-file-id',
          sendPrintFormRequired: false,
          issueRequestEventId: requestEventId,
        }),
      );
      expect(em.save).toHaveBeenCalledWith(cert);
    });

    it('Должен загрузить файл сертификата и печатную форму с правильными именами', async () => {
      (em.transaction as jest.Mock).mockImplementation(async (cb: any) => cb(em));
      const person = makeEntity(PersonEntity, {});
      const request = makeEntity(NqesRegisterRequestEntity, {
        eventId: requestEventId,
        person,
        candidate: null as any,
      });
      em.findOne.mockResolvedValue(request);
      em.save.mockResolvedValue({});
      const certBuffer = Buffer.from('cert-data');
      const printBuffer = Buffer.from('print-data');
      astralFilesService.getFileById
        .mockResolvedValueOnce(certBuffer as any)
        .mockResolvedValueOnce(printBuffer as any);
      (service as any).filesService.uploadFileAsBuffer
        .mockResolvedValueOnce({ id: 'cert-file-id' })
        .mockResolvedValueOnce({ id: 'print-file-id' });
      (em.create as jest.Mock).mockReturnValue(makeEntity(NqesCertificateEntity, {}));

      await service.saveAbonentCerts(requestEventId, makePayload() as any);

      expect(astralFilesService.getFileById).toHaveBeenNthCalledWith(1, 'cert-file-astral-id');
      expect(astralFilesService.getFileById).toHaveBeenNthCalledWith(2, 'cert-print-astral-id');
      expect((service as any).filesService.uploadFileAsBuffer).toHaveBeenNthCalledWith(
        1,
        certBuffer,
        'Иванов_Иван_Иванович_сертификат_УНЭП.pdf',
        'application/pdf',
        em,
      );
      expect((service as any).filesService.uploadFileAsBuffer).toHaveBeenNthCalledWith(
        2,
        printBuffer,
        'Иванов_Иван_Иванович_сертификат_УНЭП_печатная_форма.pdf',
        'application/pdf',
        em,
      );
    });

    it('Должен вернуть true при успешном сохранении', async () => {
      (em.transaction as jest.Mock).mockImplementation(async (cb: any) => cb(em));
      const person = makeEntity(PersonEntity, {});
      const request = makeEntity(NqesRegisterRequestEntity, {
        eventId: requestEventId,
        person,
        candidate: null as any,
      });
      em.findOne.mockResolvedValue(request);
      em.save.mockResolvedValue({});
      astralFilesService.getFileById
        .mockResolvedValueOnce(Buffer.from('cert') as any)
        .mockResolvedValueOnce(Buffer.from('print') as any);
      (service as any).filesService.uploadFileAsBuffer
        .mockResolvedValueOnce({ id: 'cert-file-id' })
        .mockResolvedValueOnce({ id: 'print-file-id' });
      (em.create as jest.Mock).mockReturnValue(makeEntity(NqesCertificateEntity, {}));

      const result = await service.saveAbonentCerts(requestEventId, makePayload() as any);

      expect(result).toBe(true);
    });
  });

  describe('[prolongLicense]: продление лицензии', () => {
    const spaceId = randomUUID();
    const personId = randomUUID();

    it('Должен выбросить NotFoundException, если физ. лицо не найдено', async () => {
      peopleRepo.findOneBy.mockResolvedValue(null);

      await expect(service.prolongLicense(spaceId, personId)).rejects.toThrow(NotFoundException);
    });

    it('Должен выбросить BadRequestException, если к физ. лицу не привязан абонент', async () => {
      peopleRepo.findOneBy.mockResolvedValue(
        makeEntity(PersonEntity, { nqesAbonentId: null, nqesLicenseEndDate: null }),
      );

      await expect(service.prolongLicense(spaceId, personId)).rejects.toThrow(
        new BadRequestException(NqesErrors.ABONENT_NOT_LINKED),
      );
    });

    it('Должен выбросить BadRequestException, если продление слишком раннее', async () => {
      const farFutureDate = dayjs().add(60, 'days').toString();
      peopleRepo.findOneBy.mockResolvedValue(
        makeEntity(PersonEntity, {
          nqesAbonentId: randomUUID(),
          nqesLicenseEndDate: farFutureDate,
        }),
      );

      await expect(service.prolongLicense(spaceId, personId)).rejects.toThrow(
        new BadRequestException(NqesErrors.LICENSE_PROLONG_TOO_EARLY),
      );
    });
  });
});

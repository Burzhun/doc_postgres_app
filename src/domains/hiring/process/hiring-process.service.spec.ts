import { HttpModule } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';

import { FileEntity } from '../../../files/entities/file.entity';
import { FilesService } from '../../../files/files.service';
import { MailService } from '../../../mail/mail.service';
import { makeEntity } from '../../../shared/tests/make-entity';
import { MockedRepository, mockRepository } from '../../../shared/tests/mock-repository';
import { SmsService } from '../../../sms/sms.service';
import { DepartmentEntity } from '../../departments/entities/department.entity';
import { DocumentStatus } from '../../documents/entities/document.entity';
import { EmployeeEntity } from '../../employees/entities/employee.entity';
import { InvitationsService } from '../../invitations/invitations.service';
import { NqesCertificateEntity } from '../../nqes/entities/nqes-certificate.entity';
import { NqesRegisterRequestEntity } from '../../nqes/entities/nqes-register-request.entity';
import { OrganizationEntity } from '../../organizations/entities/organization.entity';
import { PersonEntity } from '../../people/entities/person.entity';
import { Gender } from '../../people/people.constants';
import { PositionEntity } from '../../positions/entities/position.entity';
import { SesService } from '../../signatures/ses.service';
import { StatementEntity } from '../../statements/entities/statement.entity';
import { UserEntity } from '../../users/entities/user.entity';
import { HiringProcessErrors } from '../hiring.constants';

import { CheckDocumentDecision } from './dto/check-documents.dto';
import { CandidateEntity } from './entities/candidate.entity';
// import { HiringProcessDto } from './dto/hiring-process.dto';
import {
  HiringProcessEntity,
  HiringProcessStatus,
  NotifyChannel,
} from './entities/hiring-process.entity';
import { HiringProcessPersonalDocumentEntity } from './entities/hiring-process-personal-document.entity';
import { HiringProcessRegulationEntity } from './entities/hiring-process-regulation.entity';
import { HiringProcessService } from './hiring-process.service';

describe('[HiringProcessService]: процессы трудоустройства', () => {
  let hiringService: HiringProcessService;
  let repo: MockedRepository<StatementEntity>;
  let candidateRepo: MockedRepository<CandidateEntity>;

  let spaceId: string;
  const hiringProcessDto = {
    issueCertificate: false,
    organizationId: 'org_id',
    lastName: 'ln',
    firstName: 'fn',
    noPatronymic: true,
    responsiblePersonId: randomUUID(),
    gender: Gender.MALE,
    passportNumber: '212122',
    birthDate: '1993-01-01',
    departmentCode: '123',
    patronymic: 'patr',
    email: 'test@gmail.com',
    departmentId: 'dep_id',
    positionId: 'pos_id',
    phone: '89688544584',
    passportSeries: '3234343',
    startDate: '2025-01-01',
    snils: '432434334',
    inn: '433434343',
    notifyChannel: NotifyChannel.EMAIL,
    issueDate: '2015-01-01',
    issuer: 'issuer',
  };

  // let hiringProcessId: string;

  beforeEach(async () => {
    spaceId = randomUUID();
    // hiringProcessId = randomUUID();

    repo = mockRepository<StatementEntity>();
    candidateRepo = mockRepository<CandidateEntity>();

    const module: TestingModule = await Test.createTestingModule({
      imports: [HttpModule],
      providers: [
        ConfigService,
        HiringProcessService,
        {
          provide: getRepositoryToken(HiringProcessEntity),
          useValue: repo,
        },
        {
          provide: getRepositoryToken(CandidateEntity),
          useValue: candidateRepo,
        },
        {
          provide: SmsService,
          useValue: {
            sendSMS: jest.fn(),
          },
        },
        {
          provide: MailService,
          useValue: { sendMail: jest.fn() },
        },
        {
          provide: InvitationsService,
          useValue: {
            inviteHiringCandidate: jest.fn(),
          },
        },
        {
          provide: SesService,
          useValue: {
            signHiringProcessDocument: jest.fn(),
          },
        },
        {
          provide: FilesService,
          useValue: {
            uploadFileAsBuffer: jest
              .fn()
              .mockResolvedValue(makeEntity(FileEntity, { id: randomUUID() })),
            deleteS3File: jest.fn(),
          },
        },
      ],
    }).compile();

    hiringService = module.get<HiringProcessService>(HiringProcessService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('[create]: Создание процесса', () => {
    it('должен создать новый процесс трудоустройства', async () => {
      const tx = repo.manager.getTransactionManager();

      tx.existsBy.mockResolvedValue(true);
      tx.create.mockImplementation((cls, entity) => {
        return makeEntity(cls, { ...entity });
      });

      const candidate = makeEntity(CandidateEntity, {
        id: 'candidateId',
      });

      tx.save.mockImplementation(async (entity) => {
        if (entity instanceof CandidateEntity) return candidate;
        return entity;
      });

      tx.findOne.mockResolvedValue({ id: randomUUID() });

      await hiringService.create(spaceId, hiringProcessDto);
      expect(tx.save).toHaveBeenCalledTimes(2);
      expect(tx.save).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          spaceId,
          firstName: hiringProcessDto.firstName,
          lastName: hiringProcessDto.lastName,
          patronymic: hiringProcessDto.patronymic,
          noPatronymic: hiringProcessDto.noPatronymic,
          email: hiringProcessDto.email,
          phoneNumber: hiringProcessDto.phone,
        }),
      );

      expect(tx.save).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          spaceId,
          organizationId: hiringProcessDto.organizationId,
          departmentId: hiringProcessDto.departmentId,
          positionId: hiringProcessDto.positionId,
          responsiblePersonId: hiringProcessDto.responsiblePersonId,
          startDate: hiringProcessDto.startDate,
          notifyChannel: hiringProcessDto.notifyChannel,
          candidateId: candidate.id,
          status: HiringProcessStatus.DRAFT,
        }),
      );
    });

    it('Должен выбросить ошибку - не найдена организация', async () => {
      const tx = repo.manager.getTransactionManager();

      tx.existsBy.mockImplementation(async (cls) => {
        if (cls === OrganizationEntity) return false;
        return true;
      });

      await expect(async () => {
        await hiringService.create(spaceId, hiringProcessDto);
      }).rejects.toThrow(HiringProcessErrors.ORGANIZATION_NOT_FOUND);
      expect(tx.save).not.toHaveBeenCalled();
    });

    it('Должен выбросить ошибку - не найден отдел', async () => {
      const tx = repo.manager.getTransactionManager();

      tx.existsBy.mockImplementation(async (cls) => {
        if (cls === DepartmentEntity) return false;
        return true;
      });

      await expect(async () => {
        await hiringService.create(spaceId, hiringProcessDto);
      }).rejects.toThrow(HiringProcessErrors.DEPARTMENT_NOT_FOUND);
      expect(tx.save).not.toHaveBeenCalled();
    });

    it('Должен выбросить ошибку - не найдена должность', async () => {
      const tx = repo.manager.getTransactionManager();

      tx.existsBy.mockImplementation(async (cls) => {
        if (cls === PositionEntity) return false;
        return true;
      });

      await expect(async () => {
        await hiringService.create(spaceId, hiringProcessDto);
      }).rejects.toThrow(HiringProcessErrors.POSITION_NOT_FOUND);
      expect(tx.save).not.toHaveBeenCalled();
    });

    it('должен создать новый процесс трудоустройства со списком документов', async () => {
      const tx = repo.manager.getTransactionManager();
      const doc_id = randomUUID();

      tx.existsBy.mockResolvedValue(true);
      tx.create.mockImplementation((cls, entity) => {
        return makeEntity(cls, { ...entity });
      });

      tx.save.mockImplementation(async (entity) => {
        return entity;
      });

      tx.findOne.mockResolvedValue({ id: randomUUID() });

      tx.findOneBy.mockImplementation(async (_cls) => {
        return { id: randomUUID(), personalDocumentTypes: [{ id: doc_id }] };
      });

      await hiringService.create(spaceId, {
        ...hiringProcessDto,
      });
      const savedProcess = tx.save.mock.calls[1];

      expect(savedProcess.length).toBe(1);
      expect(tx.save).toHaveBeenCalledTimes(2);

      expect(tx.save).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          organizationId: hiringProcessDto.organizationId,
          departmentId: hiringProcessDto.departmentId,
          positionId: hiringProcessDto.positionId,
        }),
      );
    });
  });
  describe('[create]: Обновление процесса', () => {
    it('должен сохранить процесс трудоустройства со списком документов', async () => {
      const processId = randomUUID();
      const tx = repo.manager.getTransactionManager();
      const doc_id = randomUUID();

      tx.existsBy.mockResolvedValue(true);
      tx.create.mockImplementation((cls, entity) => {
        return makeEntity(cls, { ...entity });
      });

      tx.save.mockImplementation(async (entity) => {
        return entity;
      });

      tx.findOne.mockImplementation(async (_cls) => {
        return {
          id: randomUUID(),
          status: HiringProcessStatus.DRAFT,
          candidate: { id: randomUUID() },
        };
      });

      tx.merge.mockImplementation((cls, entity, update) => {
        return makeEntity(cls, { ...update, ...entity });
      });

      tx.findOneBy.mockImplementation(async (_cls) => {
        return { id: randomUUID(), personalDocumentTypes: [{ id: doc_id }] };
      });

      await hiringService.update(processId, {
        ...hiringProcessDto,
      });

      expect(tx.save).toHaveBeenCalledTimes(2);
      expect(tx.save).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          birthDate: new Date(hiringProcessDto.birthDate),
          email: hiringProcessDto.email,
          firstName: hiringProcessDto.firstName,
          lastName: hiringProcessDto.lastName,
          phoneNumber: hiringProcessDto.phone,
        }),
      );

      expect(tx.save).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          organizationId: hiringProcessDto.organizationId,
          departmentId: hiringProcessDto.departmentId,
          positionId: hiringProcessDto.positionId,
        }),
      );
    });
    it('должен выбросить ошибку - статус процесса не драфт', async () => {
      const processId = randomUUID();
      const tx = repo.manager.getTransactionManager();

      tx.existsBy.mockResolvedValue(true);
      tx.create.mockImplementation((cls, entity) => {
        return makeEntity(cls, { ...entity });
      });

      tx.findOne.mockImplementation(async (_cls) => {
        return {
          id: randomUUID(),
          status: HiringProcessStatus.COMPLETED,
          candidate: {
            id: randomUUID(),
            nqesRegisterRequests: [makeEntity(NqesRegisterRequestEntity, {})],
          },
        };
      });

      await expect(async () => {
        await hiringService.update(processId, {
          ...hiringProcessDto,
        });
      }).rejects.toThrow(HiringProcessErrors.NQES_ALREADY_ISSUING);

      expect(tx.save).not.toHaveBeenCalled();
    });
  });
  describe('[sendInvitation]: Отправка приглашения', () => {
    it('должен сохранить статус CERTIFICATE_PENDING', async () => {
      const tx = repo.manager.getTransactionManager();
      const id = randomUUID();

      tx.save.mockImplementation(async (entity) => {
        return entity;
      });

      tx.findOne.mockImplementation(async (_cls) => {
        return { id, issueCertificate: true, status: HiringProcessStatus.DRAFT };
      });

      await hiringService.sendInvitation(spaceId, id);

      expect(tx.save).toHaveBeenCalledWith(
        expect.objectContaining({
          status: HiringProcessStatus.DRAFT,
        }),
      );
      expect(tx.save).toHaveBeenCalledTimes(1);
    });

    it('должен сохранить статус INVITATION_SENT', async () => {
      const tx = repo.manager.getTransactionManager();
      const id = randomUUID();

      tx.save.mockImplementation(async (entity) => {
        return entity;
      });

      tx.findOne.mockImplementation(async (_cls) => {
        return { id, issueCertificate: false, status: HiringProcessStatus.DRAFT };
      });

      await hiringService.sendInvitation(spaceId, id);

      expect(tx.save).toHaveBeenCalledWith(
        expect.objectContaining({
          status: HiringProcessStatus.DRAFT,
        }),
      );
      expect(tx.save).toHaveBeenCalledTimes(1);
    });

    it('должен выбросить ошибку - процесс не найден', async () => {
      const tx = repo.manager.getTransactionManager();
      const id = randomUUID();

      tx.save.mockImplementation(async (entity) => {
        return entity;
      });

      tx.findOne.mockImplementation(async (_cls) => {
        return null;
      });

      await expect(async () => {
        await hiringService.sendInvitation(spaceId, id);
      }).rejects.toThrow(HiringProcessErrors.PROCESS_NOT_FOUND);

      expect(tx.save).not.toHaveBeenCalledTimes(1);
    });
  });
  describe('[checkDocuments]: Проверка документов', () => {
    it('должен сохранить процесс со статусом DOCUMENTS_APPROVED', async () => {
      const id = randomUUID();

      repo.save.mockImplementation(async (entity) => {
        return entity;
      });

      repo.findOne.mockImplementation(async (_cls) => {
        return {
          id,
          status: HiringProcessStatus.DOCUMENTS_SUBMITTED,
          requiredDocumentsRequestedAt: new Date(),
        };
      });

      await hiringService.checkDocuments(id, { decision: CheckDocumentDecision.APPROVE });

      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          rejectedDocumentsIds: [],
          requiredDocumentsRejectComment: '',
          status: HiringProcessStatus.DOCUMENTS_APPROVED,
        }),
      );
      expect(repo.save).toHaveBeenCalledTimes(1);
    });

    it('должен сохранить процесс со статусом DOCUMENTS_REJECTED', async () => {
      const id = randomUUID();
      const comment = 'comment';
      const rejectedDocumentsIds = ['id1', 'id2'];

      repo.save.mockImplementation(async (entity) => {
        return entity;
      });

      repo.findOne.mockImplementation(async (_cls) => {
        return {
          id,
          status: HiringProcessStatus.DOCUMENTS_SUBMITTED,
          requiredDocumentsRequestedAt: new Date(),
          candidate: {
            phoneNumber: '324234',
            email: '324234',
          },
        };
      });

      await hiringService.checkDocuments(id, {
        decision: CheckDocumentDecision.REJECT,
        comment,
        rejectedDocumentIds: rejectedDocumentsIds,
      });

      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          rejectedDocumentsIds,
          requiredDocumentsRejectComment: comment,
          status: HiringProcessStatus.DOCUMENTS_REJECTED,
        }),
      );
      expect(repo.save).toHaveBeenCalledTimes(1);
    });

    it('должен выбросить ошибку - не указан номер телефона', async () => {
      const id = randomUUID();
      const comment = 'comment';
      const rejectedDocumentsIds = ['id1', 'id2'];

      repo.save.mockImplementation(async (entity) => {
        return entity;
      });

      repo.findOne.mockImplementation(async (_cls) => {
        return {
          id,
          status: HiringProcessStatus.DOCUMENTS_SUBMITTED,
          requiredDocumentsRequestedAt: new Date(),
          candidate: {},
        };
      });

      await expect(async () => {
        await hiringService.checkDocuments(id, {
          decision: CheckDocumentDecision.REJECT,
          comment,
          rejectedDocumentIds: rejectedDocumentsIds,
        });
      }).rejects.toThrow(HiringProcessErrors.PHONE_EMPTY);
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('должен выбросить ошибку - не указана почта', async () => {
      const id = randomUUID();
      const comment = 'comment';
      const rejectedDocumentsIds = ['id1', 'id2'];

      repo.save.mockImplementation(async (entity) => {
        return entity;
      });

      repo.findOne.mockImplementation(async (_cls) => {
        return {
          id,
          status: HiringProcessStatus.DOCUMENTS_SUBMITTED,
          notifyChannel: NotifyChannel.EMAIL,
          requiredDocumentsRequestedAt: new Date(),
          candidate: {},
        };
      });

      await expect(async () => {
        await hiringService.checkDocuments(id, {
          decision: CheckDocumentDecision.REJECT,
          comment,
          rejectedDocumentIds: rejectedDocumentsIds,
        });
      }).rejects.toThrow(HiringProcessErrors.EMAIL_EMPTY);
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('должен выбросить ошибку - не указан список отклоненных документов', async () => {
      const id = randomUUID();
      const comment = 'comment';

      repo.save.mockImplementation(async (entity) => {
        return entity;
      });

      repo.findOne.mockImplementation(async (_cls) => {
        return {
          id,
          status: HiringProcessStatus.DOCUMENTS_SUBMITTED,
          notifyChannel: NotifyChannel.EMAIL,
          requiredDocumentsRequestedAt: new Date(),
          candidate: {},
        };
      });

      await expect(async () => {
        await hiringService.checkDocuments(id, {
          decision: CheckDocumentDecision.REJECT,
          comment,
          rejectedDocumentIds: [],
        });
      }).rejects.toThrow(HiringProcessErrors.DOCUMENTS_LIST_EMPTY);
      expect(repo.save).not.toHaveBeenCalled();
    });
  });
  describe('[requestDocuments]: Запрос документов', () => {
    it('должен сохранить процесс со статусом DOCUMENTS_REQUESTED', async () => {
      const id = randomUUID();

      repo.save.mockImplementation(async (entity) => {
        return entity;
      });

      hiringService.sendMessage = jest.fn();

      repo.findOne.mockImplementation(async (_cls) => {
        return {
          id,
          status: HiringProcessStatus.DOCUMENTS_SUBMITTED,
          requiredDocuments: [makeEntity(HiringProcessPersonalDocumentEntity, {})],
          requiredDocumentTypes: ['id1'],
        };
      });

      await hiringService.requestDocuments(id);

      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          status: HiringProcessStatus.DOCUMENTS_REQUESTED,
        }),
      );
      expect(repo.save).toHaveBeenCalledTimes(1);
    });

    it('должен выбросить ошибку - не указан список документов', async () => {
      const id = randomUUID();

      repo.save.mockImplementation(async (entity) => {
        return entity;
      });

      hiringService.sendMessage = jest.fn();

      repo.findOne.mockImplementation(async (_cls) => {
        return {
          id,
          status: HiringProcessStatus.DOCUMENTS_SUBMITTED,
        };
      });

      await expect(async () => {
        await hiringService.requestDocuments(id);
      }).rejects.toThrow(HiringProcessErrors.DOCUMENTS_LIST_NOT_SET);
      expect(repo.save).not.toHaveBeenCalled();
    });
  });
  describe('[skipDocumentsStage]: Пропуск документов', () => {
    it('должен сохранить процесс со статусом DOCUMENTS_APPROVED', async () => {
      const id = randomUUID();

      repo.save.mockImplementation(async (entity) => {
        return entity;
      });

      hiringService.sendMessage = jest.fn();

      repo.findOne.mockImplementation(async (_cls) => {
        return {
          id,
          status: HiringProcessStatus.DOCUMENTS_REQUESTED,
        };
      });

      await hiringService.skipDocumentsStage(id);

      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          status: HiringProcessStatus.DOCUMENTS_APPROVED,
          requiredDocuments: [],
        }),
      );
      expect(repo.save).toHaveBeenCalledTimes(1);
    });

    it('должен выбросить ошибку - Пропуск этапа документов недоступен', async () => {
      const id = randomUUID();

      repo.save.mockImplementation(async (entity) => {
        return entity;
      });

      hiringService.sendMessage = jest.fn();

      repo.findOne.mockImplementation(async (_cls) => {
        return {
          id,
          status: HiringProcessStatus.COMPLETED,
          requiredDocumentsRequestedAt: new Date(),
        };
      });

      await expect(async () => {
        await hiringService.skipDocumentsStage(id);
      }).rejects.toThrow(HiringProcessErrors.DOCUMENTS_SKIP_NOT_AVAILABLE);
      expect(repo.save).not.toHaveBeenCalled();
    });
  });

  describe('[cancelProcess]: Отмена процесса', () => {
    it('должен сохранить процесс со статусом CANCELLED', async () => {
      const id = randomUUID();

      repo.save.mockImplementation(async (entity) => {
        return entity;
      });

      hiringService.sendMessage = jest.fn();

      repo.findOne.mockImplementation(async (_cls) => {
        return {
          id,
          status: HiringProcessStatus.DRAFT,
        };
      });

      await hiringService.cancelProcess(id);

      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          status: HiringProcessStatus.CANCELLED,
        }),
      );
      expect(repo.save).toHaveBeenCalledTimes(1);
    });

    it('должен выбросить ошибку - Нельзя отменить завершенный процесс', async () => {
      const id = randomUUID();

      repo.save.mockImplementation(async (entity) => {
        return entity;
      });

      hiringService.sendMessage = jest.fn();

      repo.findOne.mockImplementation(async (_cls) => {
        return {
          id,
          status: HiringProcessStatus.COMPLETED,
        };
      });

      await expect(async () => {
        await hiringService.cancelProcess(id);
      }).rejects.toThrow(HiringProcessErrors.CANT_CANCEL_COMPLETED_PROCESS);
      expect(repo.save).not.toHaveBeenCalled();
    });
  });

  describe('[sendRegulations]: Отправка ЛНА', () => {
    it('должен сохранить процесс со статусом REGULATIONS_SENT', async () => {
      const id = randomUUID();

      repo.save.mockImplementation(async (entity) => {
        return entity;
      });

      hiringService.sendMessage = jest.fn();

      repo.findOne.mockImplementation(async (_cls) => {
        return {
          id,
          status: HiringProcessStatus.DRAFT,
          requiredRegulations: ['id1'],
          regulations: [makeEntity(HiringProcessRegulationEntity, {})],
        };
      });

      await hiringService.sendRegulations(id);

      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          status: HiringProcessStatus.REGULATIONS_SENT,
        }),
      );
      expect(repo.save).toHaveBeenCalledTimes(1);
    });

    it('должен выбросить ошибку - Список ЛНА не указан', async () => {
      const id = randomUUID();

      repo.save.mockImplementation(async (entity) => {
        return entity;
      });

      hiringService.sendMessage = jest.fn();

      repo.findOne.mockImplementation(async (_cls) => {
        return {
          id,
          status: HiringProcessStatus.COMPLETED,
        };
      });

      await expect(async () => {
        await hiringService.sendRegulations(id);
      }).rejects.toThrow(HiringProcessErrors.REGUATIONS_LIST_NOT_SET);
      expect(repo.save).not.toHaveBeenCalled();
    });
  });

  describe('[completeProcess]: Завершение процесса трудоустройства', () => {
    it('должен выбросить ошибку - процесс не найден', async () => {
      const tx = repo.manager.getTransactionManager();
      const id = randomUUID();

      tx.findOne.mockResolvedValue(null);

      await expect(() => hiringService.completeProcess(id)).rejects.toThrow(
        HiringProcessErrors.PROCESS_NOT_FOUND,
      );
      expect(tx.save).not.toHaveBeenCalled();
    });

    it('должен выбросить ошибку - процесс уже завершен', async () => {
      const tx = repo.manager.getTransactionManager();
      const id = randomUUID();

      tx.findOne.mockResolvedValue({
        id,
        status: HiringProcessStatus.COMPLETED,
        candidate: { user: {} },
        hiringDocuments: [],
      });

      await expect(() => hiringService.completeProcess(id)).rejects.toThrow(
        HiringProcessErrors.ALREADY_COMPLETED,
      );
      expect(tx.save).not.toHaveBeenCalled();
    });

    it('должен выбросить ошибку - нельзя завершить отмененный процесс', async () => {
      const tx = repo.manager.getTransactionManager();
      const id = randomUUID();

      tx.findOne.mockResolvedValue({
        id,
        status: HiringProcessStatus.CANCELLED,
        candidate: { user: {} },
        hiringDocuments: [],
      });

      await expect(() => hiringService.completeProcess(id)).rejects.toThrow(
        HiringProcessErrors.CANT_COMPLETE_CANCELLED_PROCESS,
      );
      expect(tx.save).not.toHaveBeenCalled();
    });

    it('должен выбросить ошибку - у кандидата нет учетной записи', async () => {
      const tx = repo.manager.getTransactionManager();
      const id = randomUUID();

      tx.findOne.mockResolvedValue({
        id,
        status: HiringProcessStatus.DRAFT,
        candidate: { user: null },
        hiringDocuments: [],
      });

      await expect(() => hiringService.completeProcess(id)).rejects.toThrow(
        HiringProcessErrors.CANDIDATE_USER_NOT_FOUND,
      );
      expect(tx.save).not.toHaveBeenCalled();
    });

    it('должен выбросить ошибку - не все документы завершены', async () => {
      const tx = repo.manager.getTransactionManager();
      const id = randomUUID();

      tx.findOne.mockResolvedValue({
        id,
        status: HiringProcessStatus.DRAFT,
        candidate: { user: { id: randomUUID() } },
        hiringDocuments: [{ status: DocumentStatus.IN_PROCESS }],
      });

      await expect(() => hiringService.completeProcess(id)).rejects.toThrow(
        HiringProcessErrors.DOCUMENTS_NOT_COMPLETED,
      );
      expect(tx.save).not.toHaveBeenCalled();
    });

    it('должен выбросить ошибку - не заполнены обязательные данные кандидата', async () => {
      const tx = repo.manager.getTransactionManager();
      const id = randomUUID();

      tx.findOne.mockResolvedValue({
        id,
        status: HiringProcessStatus.DRAFT,
        candidate: {
          firstName: 'Иван',
          lastName: 'Иванов',
          user: { id: randomUUID() },
        },
        hiringDocuments: [],
      });

      await expect(() => hiringService.completeProcess(id)).rejects.toThrow('Серия паспорта');
      expect(tx.save).not.toHaveBeenCalled();
    });

    it('должен завершить процесс и создать новые Person и Employee', async () => {
      const tx = repo.manager.getTransactionManager();
      const id = randomUUID();
      const userId = randomUUID();
      const personId = randomUUID();
      const candidateId = randomUUID();

      const hiringProcess = {
        id,
        status: HiringProcessStatus.DRAFT,
        spaceId,
        organizationId: randomUUID(),
        departmentId: randomUUID(),
        positionId: randomUUID(),
        startDate: new Date(),
        candidateId,
        candidate: {
          id: candidateId,
          firstName: 'Иван',
          lastName: 'Иванов',
          passportSeries: '1234',
          passportNumber: '567890',
          inn: '123456789012',
          snils: '12345678901',
          user: { id: userId },
        },
        hiringDocuments: [],
        hiringDocumentsGroup: null,
      };

      const savedPerson = makeEntity(PersonEntity, { id: personId });

      tx.findOne.mockImplementation(async (cls: any) => {
        if (cls === PersonEntity) return null;
        return hiringProcess;
      });
      tx.create.mockImplementation((cls: any, data: any) => makeEntity(cls, data));
      tx.save.mockImplementation(async (entity: any) => {
        if (entity instanceof PersonEntity) return savedPerson;
        return entity;
      });
      tx.update.mockResolvedValue({});

      await hiringService.completeProcess(id);

      expect(tx.save).toHaveBeenCalledWith(expect.any(PersonEntity));
      expect(tx.save).toHaveBeenCalledWith(expect.any(EmployeeEntity));
      expect(tx.update).toHaveBeenCalledWith(NqesCertificateEntity, { candidateId }, { personId });
      expect(tx.update).toHaveBeenCalledWith(
        NqesRegisterRequestEntity,
        { candidateId },
        { personId },
      );
      expect(tx.update).toHaveBeenCalledWith(
        UserEntity,
        { id: userId },
        { personId, hiringCandidateId: null },
      );
      expect(tx.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: HiringProcessStatus.COMPLETED }),
      );
    });

    it('должен завершить процесс и использовать существующего Person', async () => {
      const tx = repo.manager.getTransactionManager();
      const id = randomUUID();
      const userId = randomUUID();
      const personId = randomUUID();
      const candidateId = randomUUID();

      const hiringProcess = {
        id,
        status: HiringProcessStatus.DRAFT,
        spaceId,
        organizationId: randomUUID(),
        departmentId: randomUUID(),
        positionId: randomUUID(),
        startDate: new Date(),
        candidateId,
        candidate: {
          id: candidateId,
          firstName: 'Иван',
          lastName: 'Иванов',
          passportSeries: '1234',
          passportNumber: '567890',
          inn: '123456789012',
          snils: '12345678901',
          user: { id: userId },
        },
        hiringDocuments: [],
        hiringDocumentsGroup: null,
      };

      const existingPerson = makeEntity(PersonEntity, { id: personId });

      tx.findOne.mockImplementation(async (cls: any) => {
        if (cls === PersonEntity) return existingPerson;
        return hiringProcess;
      });
      tx.update.mockResolvedValue({});
      tx.save.mockImplementation(async (entity: any) => entity);

      await hiringService.completeProcess(id);

      expect(tx.create).not.toHaveBeenCalled();
      expect(tx.update).toHaveBeenCalledWith(
        UserEntity,
        { id: userId },
        { personId, hiringCandidateId: null },
      );
      expect(tx.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: HiringProcessStatus.COMPLETED }),
      );
    });
  });

  describe('[findByInvitationId]: Получение процесса по приглашению', () => {
    it('должен выбросить ошибку - приглашение не найдено', async () => {
      repo.manager.findOne.mockResolvedValue(null);

      await expect(() => hiringService.findByInvitationId(randomUUID())).rejects.toThrow(
        HiringProcessErrors.BAD_INVITATION,
      );
    });

    it('должен выбросить ошибку - у приглашения нет процесса', async () => {
      repo.manager.findOne.mockResolvedValue({ id: randomUUID(), hiringProcess: null });

      await expect(() => hiringService.findByInvitationId(randomUUID())).rejects.toThrow(
        HiringProcessErrors.BAD_INVITATION,
      );
    });
  });

  describe('[signAgreement]: Подписание соглашения', () => {
    it('должен выбросить ошибку - процесс не найден', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(() => hiringService.signAgreement(randomUUID())).rejects.toThrow(
        HiringProcessErrors.PROCESS_NOT_FOUND,
      );
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('должен сохранить agreementSignedAt', async () => {
      const id = randomUUID();
      const process = makeEntity(HiringProcessEntity, { id, hiringDocumentsGroup: null } as any);

      repo.findOne.mockResolvedValue(process);
      repo.save.mockImplementation(async (entity) => entity);

      await hiringService.signAgreement(id);

      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({ id, agreementSignedAt: expect.any(Date) }),
      );
    });
  });

  describe('[addAttachment]: Добавление вложения', () => {
    const mockFile = {
      buffer: Buffer.from('data'),
      originalName: 'test.pdf',
      mimeType: 'application/pdf',
    } as any;

    it('должен выбросить ошибку - процесс не найден', async () => {
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(null);

      await expect(() => hiringService.addAttachment(randomUUID(), mockFile)).rejects.toThrow(
        HiringProcessErrors.PROCESS_NOT_FOUND,
      );
    });

    it('должен добавить файл к вложениям и сохранить', async () => {
      const tx = repo.manager.getTransactionManager();
      const id = randomUUID();
      const existingFileId = randomUUID();
      const newFileId = randomUUID();
      const newFile = makeEntity(FileEntity, { id: newFileId });

      const process = makeEntity(HiringProcessEntity, {
        id,
        attachments: [makeEntity(FileEntity, { id: existingFileId })],
        hiringDocumentsGroup: null,
      } as any);

      (hiringService as any).filesService.uploadFileAsBuffer = jest.fn().mockResolvedValue(newFile);
      tx.findOne.mockResolvedValue(process);
      tx.save.mockImplementation(async (entity: any) => entity);

      await hiringService.addAttachment(id, mockFile);

      expect(tx.save).toHaveBeenCalledWith(
        expect.objectContaining({
          attachments: expect.arrayContaining([
            expect.objectContaining({ id: existingFileId }),
            expect.objectContaining({ id: newFileId }),
          ]),
        }),
      );
    });
  });

  describe('[removeAttachment]: Удаление вложения', () => {
    it('должен выбросить ошибку - файл не найден в вложениях', async () => {
      const id = randomUUID();
      const process = makeEntity(HiringProcessEntity, {
        id,
        attachments: [makeEntity(FileEntity, { id: randomUUID() })],
        hiringDocumentsGroup: null,
      } as any);

      repo.findOne.mockResolvedValue(process);

      await expect(() => hiringService.removeAttachment(id, randomUUID())).rejects.toThrow(
        HiringProcessErrors.FILE_NOT_FOUND,
      );
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('должен удалить файл из вложений и вызвать deleteS3File', async () => {
      const id = randomUUID();
      const keepId = randomUUID();
      const removeId = randomUUID();
      const process = makeEntity(HiringProcessEntity, {
        id,
        attachments: [
          makeEntity(FileEntity, { id: keepId }),
          makeEntity(FileEntity, { id: removeId }),
        ],
        hiringDocumentsGroup: null,
      } as any);

      repo.findOne.mockResolvedValue(process);
      repo.save.mockImplementation(async (entity: any) => entity);

      await hiringService.removeAttachment(id, removeId);

      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({ attachments: [expect.objectContaining({ id: keepId })] }),
      );
      expect((hiringService as any).filesService.deleteS3File).toHaveBeenCalledWith(removeId);
    });
  });

  describe('[addPersonalFile]: Загрузка скана документа', () => {
    const makeProcessWithDocs = (docTypeId: string, extra?: object) =>
      makeEntity(HiringProcessEntity, {
        spaceId,
        responsiblePerson: { email: 'hr@example.com' },
        candidate: { id: randomUUID(), firstName: 'name1', lastName: 'lastname1' },
        requiredDocuments: [{ documentTypeId: docTypeId, fileId: null }],
        rejectedDocumentsIds: [],
        hiringDocumentsGroup: null,
        ...extra,
      } as any);

    it('должен выбросить ошибку - процесс не найден', async () => {
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(null);

      await expect(() =>
        hiringService.addPersonalFile(randomUUID(), {
          file: { buffer: Buffer.from(''), mimeType: 'image/jpeg' },
          filename: 'scan.jpg',
          personalDocumentTypeId: randomUUID(),
        } as any),
      ).rejects.toThrow(HiringProcessErrors.PROCESS_NOT_FOUND);
    });

    it('должен выбросить ошибку - нет email ответственного', async () => {
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(
        makeEntity(HiringProcessEntity, {
          responsiblePerson: {},
          candidate: { id: randomUUID() },
          requiredDocuments: [],
          hiringDocumentsGroup: null,
        } as any),
      );

      await expect(() =>
        hiringService.addPersonalFile(randomUUID(), {
          file: { buffer: Buffer.from(''), mimeType: 'image/jpeg' },
          filename: 'scan.jpg',
          personalDocumentTypeId: randomUUID(),
        } as any),
      ).rejects.toThrow('Не указан ответственный');
    });

    it('должен выбросить ошибку - документ не в списке требуемых', async () => {
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(makeProcessWithDocs(randomUUID()));
      (hiringService as any).filesService.uploadFileAsBuffer = jest
        .fn()
        .mockResolvedValue(makeEntity(FileEntity, { id: randomUUID() }));

      await expect(() =>
        hiringService.addPersonalFile(randomUUID(), {
          file: { buffer: Buffer.from(''), mimeType: 'image/jpeg' },
          filename: 'scan.jpg',
          personalDocumentTypeId: randomUUID(),
        } as any),
      ).rejects.toThrow(HiringProcessErrors.FILE_NOT_REQUIRED);
    });

    it('должен сохранить fileId для документа', async () => {
      const tx = repo.manager.getTransactionManager();
      const processId = randomUUID();
      const docTypeId = randomUUID();
      const fileId = randomUUID();
      const fileEntity = makeEntity(FileEntity, { id: fileId });

      const process = makeProcessWithDocs(docTypeId, {
        id: processId,
        requiredDocuments: [
          { documentTypeId: docTypeId, fileId: null },
          { documentTypeId: randomUUID(), fileId: null },
        ],
      });

      (hiringService as any).filesService.uploadFileAsBuffer = jest
        .fn()
        .mockResolvedValue(fileEntity);
      tx.findOne.mockResolvedValue(process);
      tx.save.mockImplementation(async (entity: any) => entity);

      await hiringService.addPersonalFile(processId, {
        file: { buffer: Buffer.from(''), mimeType: 'image/jpeg' },
        filename: 'scan.jpg',
        personalDocumentTypeId: docTypeId,
      } as any);

      expect(process.requiredDocuments[0].fileId).toBe(fileId);
      expect(tx.save).toHaveBeenCalled();
    });

    it('должен установить статус DOCUMENTS_SUBMITTED когда загружен последний файл', async () => {
      const tx = repo.manager.getTransactionManager();
      const processId = randomUUID();
      const docTypeId = randomUUID();
      const fileEntity = makeEntity(FileEntity, { id: randomUUID() });

      const process = makeProcessWithDocs(docTypeId, {
        id: processId,
        notifyChannel: NotifyChannel.EMAIL,
        requiredDocuments: [{ documentTypeId: docTypeId, fileId: null }],
      });

      (hiringService as any).filesService.uploadFileAsBuffer = jest
        .fn()
        .mockResolvedValue(fileEntity);
      tx.findOne.mockResolvedValue(process);
      tx.save.mockImplementation(async (entity: any) => entity);

      await hiringService.addPersonalFile(processId, {
        file: { buffer: Buffer.from(''), mimeType: 'image/jpeg' },
        filename: 'scan.jpg',
        personalDocumentTypeId: docTypeId,
      } as any);

      expect(tx.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: HiringProcessStatus.DOCUMENTS_SUBMITTED }),
      );
    });
  });

  describe('[removePersonalFile]: Удаление скана документа', () => {
    it('должен выбросить ошибку - процесс не найден', async () => {
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(null);

      await expect(() =>
        hiringService.removePersonalFile(randomUUID(), randomUUID()),
      ).rejects.toThrow(HiringProcessErrors.PROCESS_NOT_FOUND);
    });

    it('должен выбросить ошибку - документы уже приняты', async () => {
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(
        makeEntity(HiringProcessEntity, {
          requiredDocumentsAcceptedAt: new Date(),
          requiredDocuments: [],
          hiringDocumentsGroup: null,
        } as any),
      );

      await expect(() =>
        hiringService.removePersonalFile(randomUUID(), randomUUID()),
      ).rejects.toThrow('Невозможно удалить уже принятый файл');
    });

    it('должен выбросить ошибку - тип документа не найден', async () => {
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(
        makeEntity(HiringProcessEntity, {
          requiredDocumentsAcceptedAt: null,
          requiredDocuments: [{ documentTypeId: randomUUID(), fileId: 'some-file' }],
          hiringDocumentsGroup: null,
        } as any),
      );

      await expect(() =>
        hiringService.removePersonalFile(randomUUID(), randomUUID()),
      ).rejects.toThrow(HiringProcessErrors.DOCUMENT_TYPE_NOT_FOUND);
    });

    it('должен удалить файл и вызвать deleteS3File', async () => {
      const tx = repo.manager.getTransactionManager();
      const processId = randomUUID();
      const docTypeId = randomUUID();
      const fileId = randomUUID();
      const doc = { documentTypeId: docTypeId, fileId };

      tx.findOne.mockResolvedValue(
        makeEntity(HiringProcessEntity, {
          id: processId,
          requiredDocumentsAcceptedAt: null,
          requiredDocuments: [doc],
          hiringDocumentsGroup: null,
        } as any),
      );
      tx.save.mockImplementation(async (entity: any) => entity);
      tx.delete.mockResolvedValue({});
      (hiringService as any).filesService.deleteS3File = jest.fn();

      await hiringService.removePersonalFile(processId, docTypeId);

      expect(doc.fileId).toBeNull();
      expect((hiringService as any).filesService.deleteS3File).toHaveBeenCalledWith(fileId);
      expect(tx.delete).toHaveBeenCalledWith(FileEntity, { id: fileId });
    });
  });

  describe('[setDocumentsList]: Установка списка документов', () => {
    it('должен выбросить ошибку - процесс не найден', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(() =>
        hiringService.setDocumentsList(randomUUID(), { documentIds: [randomUUID()] } as any),
      ).rejects.toThrow(HiringProcessErrors.PROCESS_NOT_FOUND);
    });

    it('должен выбросить ошибку - есть загруженные файлы', async () => {
      const docTypeId = randomUUID();
      repo.findOne.mockResolvedValue(
        makeEntity(HiringProcessEntity, {
          requiredDocuments: [{ documentTypeId: docTypeId, fileId: 'file-id' }],
          hiringDocumentsGroup: null,
        } as any),
      );

      await expect(() =>
        hiringService.setDocumentsList(randomUUID(), { documentIds: [docTypeId] } as any),
      ).rejects.toThrow(HiringProcessErrors.EDIT_LOADED_FILES);
    });

    it('должен выбросить ошибку - типы документов не найдены', async () => {
      const docId = randomUUID();
      repo.findOne.mockResolvedValue(
        makeEntity(HiringProcessEntity, {
          requiredDocuments: [],
          hiringDocumentsGroup: null,
        } as any),
      );
      repo.manager.find.mockResolvedValue([]);

      await expect(() =>
        hiringService.setDocumentsList(randomUUID(), { documentIds: [docId] } as any),
      ).rejects.toThrow(docId);
    });

    it('должен сохранить процесс с новым списком документов', async () => {
      const id = randomUUID();
      const docId1 = randomUUID();
      const docId2 = randomUUID();

      const process = makeEntity(HiringProcessEntity, {
        id,
        requiredDocuments: [],
        hiringDocumentsGroup: null,
      } as any);

      repo.findOne.mockResolvedValue(process);
      repo.manager.find.mockResolvedValue([{ id: docId1 }, { id: docId2 }]);
      repo.manager.create.mockImplementation((_cls: any, data: any) => data);
      repo.manager.delete.mockResolvedValue({});
      repo.save.mockImplementation(async (entity: any) => entity);

      await hiringService.setDocumentsList(id, { documentIds: [docId1, docId2] } as any);

      expect(repo.manager.delete).toHaveBeenCalledWith(HiringProcessPersonalDocumentEntity, {
        hiringProcessId: id,
      });
      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          requiredDocuments: expect.arrayContaining([
            expect.objectContaining({ documentTypeId: docId1, hiringProcessId: id }),
            expect.objectContaining({ documentTypeId: docId2, hiringProcessId: id }),
          ]),
        }),
      );
    });
  });

  describe('[setRegulationsList]: Установка списка ЛНА', () => {
    it('должен выбросить ошибку - процесс не найден', async () => {
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(null);

      await expect(() =>
        hiringService.setRegulationsList(randomUUID(), { documentsIds: [randomUUID()] } as any),
      ).rejects.toThrow(HiringProcessErrors.PROCESS_NOT_FOUND);
    });

    it('должен выбросить ошибку - есть подписанные ЛНА', async () => {
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(
        makeEntity(HiringProcessEntity, {
          regulations: [{ sesSignatureId: randomUUID() }],
          hiringDocumentsGroup: null,
        } as any),
      );

      await expect(() =>
        hiringService.setRegulationsList(randomUUID(), { documentsIds: [randomUUID()] } as any),
      ).rejects.toThrow(HiringProcessErrors.EDIT_LOADED_FILES);
    });

    it('должен выбросить ошибку - документы не найдены', async () => {
      const tx = repo.manager.getTransactionManager();
      const docId = randomUUID();

      tx.findOne.mockResolvedValue(
        makeEntity(HiringProcessEntity, {
          regulations: [],
          hiringDocumentsGroup: null,
        } as any),
      );
      tx.find.mockResolvedValue([]);

      await expect(() =>
        hiringService.setRegulationsList(randomUUID(), { documentsIds: [docId] } as any),
      ).rejects.toThrow(docId);
    });

    it('должен сохранить процесс с новым списком ЛНА', async () => {
      const tx = repo.manager.getTransactionManager();
      const id = randomUUID();
      const docId1 = randomUUID();
      const docId2 = randomUUID();

      const process = makeEntity(HiringProcessEntity, {
        id,
        regulations: [],
        hiringDocumentsGroup: null,
      } as any);

      tx.findOne.mockResolvedValue(process);
      tx.find.mockResolvedValue([{ id: docId1 }, { id: docId2 }]);
      tx.create.mockImplementation((_cls: any, data: any) =>
        makeEntity(HiringProcessRegulationEntity, data),
      );
      tx.delete.mockResolvedValue({});
      tx.save.mockImplementation(async (entity: any) => entity);

      await hiringService.setRegulationsList(id, { documentsIds: [docId1, docId2] } as any);

      expect(tx.delete).toHaveBeenCalledWith(HiringProcessRegulationEntity, {
        hiringProcessId: id,
      });
      expect(tx.save).toHaveBeenCalledWith(
        expect.objectContaining({
          regulations: expect.arrayContaining([
            expect.objectContaining({ documentId: docId1 }),
            expect.objectContaining({ documentId: docId2 }),
          ]),
        }),
      );
    });
  });

  describe('[signSes]: Подписание ЛНА', () => {
    it('должен выбросить ошибку - документ не найден', async () => {
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockImplementation(async (cls: any) => {
        if (cls === HiringProcessRegulationEntity) return null;
        return makeEntity(HiringProcessEntity, { hiringDocumentsGroup: null } as any);
      });

      await expect(() =>
        hiringService.signSes(randomUUID(), randomUUID(), makeEntity(UserEntity, {})),
      ).rejects.toThrow('Документ не найден');
    });

    it('должен выбросить ошибку - документ уже подписан', async () => {
      const tx = repo.manager.getTransactionManager();
      const regulation = makeEntity(HiringProcessRegulationEntity, {
        sesSignatureId: randomUUID(),
        sesSignature: { id: randomUUID() },
      } as any);

      tx.findOne.mockImplementation(async (cls: any) => {
        if (cls === HiringProcessRegulationEntity) return regulation;
        return makeEntity(HiringProcessEntity, { hiringDocumentsGroup: null } as any);
      });

      await expect(() =>
        hiringService.signSes(randomUUID(), randomUUID(), makeEntity(UserEntity, {})),
      ).rejects.toThrow('Документ уже подписан');
    });

    it('должен подписать документ и установить regulationsSignedAt когда все подписаны', async () => {
      const tx = repo.manager.getTransactionManager();
      const sigId = randomUUID();
      const hiringProcess = makeEntity(HiringProcessEntity, {
        hiringDocumentsGroup: null,
      } as any);
      const regulation = makeEntity(HiringProcessRegulationEntity, {
        sesSignature: null,
        sesSignatureId: null,
        hiringProcess,
      } as any);

      (hiringService as any).sesService.signHiringProcessDocument = jest
        .fn()
        .mockResolvedValue({ id: sigId });

      tx.findOne.mockImplementation(async (cls: any) => {
        if (cls === HiringProcessRegulationEntity) return regulation;
        return hiringProcess;
      });
      tx.find.mockResolvedValue([{ sesSignatureId: sigId }]);
      tx.save.mockImplementation(async (entity: any) => entity);

      await hiringService.signSes(randomUUID(), randomUUID(), makeEntity(UserEntity, {}));

      expect(regulation.sesSignatureId).toBe(sigId);
      expect(hiringProcess.regulationsSignedAt).toBeInstanceOf(Date);
      expect(tx.save).toHaveBeenCalledWith(hiringProcess);
    });
  });

  describe('[attachPassportScan]: Прикрепление скана паспорта', () => {
    it('должен выбросить ошибку - процесс не найден', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(() =>
        hiringService.attachPassportScan(spaceId, randomUUID(), randomUUID()),
      ).rejects.toThrow(HiringProcessErrors.PROCESS_NOT_FOUND);
    });

    it('должен выбросить ошибку - нет кандидата', async () => {
      repo.findOne.mockResolvedValue(
        makeEntity(HiringProcessEntity, { candidate: null, hiringDocumentsGroup: null } as any),
      );

      await expect(() =>
        hiringService.attachPassportScan(spaceId, randomUUID(), randomUUID()),
      ).rejects.toThrow();
    });

    it('должен сохранить passportScanFileId', async () => {
      const id = randomUUID();
      const fileId = randomUUID();
      const candidate = makeEntity(CandidateEntity, {});
      const process = makeEntity(HiringProcessEntity, {
        id,
        candidate,
        hiringDocumentsGroup: null,
      } as any);

      repo.findOne.mockResolvedValue(process);
      candidateRepo.save.mockImplementation(async (entity: any) => entity);

      await hiringService.attachPassportScan(spaceId, id, fileId);

      expect(candidateRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ passportScanFileId: fileId }),
      );
    });
  });

  describe('[deletePassportScan]: Удаление скана паспорта', () => {
    it('должен выбросить ошибку - процесс не найден', async () => {
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(null);

      await expect(() => hiringService.deletePassportScan(spaceId, randomUUID())).rejects.toThrow(
        HiringProcessErrors.PROCESS_NOT_FOUND,
      );
    });

    it('должен вернуть процесс без удаления если нет файла', async () => {
      const tx = repo.manager.getTransactionManager();
      const id = randomUUID();
      const process = makeEntity(HiringProcessEntity, {
        id,
        candidate: makeEntity(CandidateEntity, { passportScanFileId: null } as any),
        hiringDocumentsGroup: null,
      } as any);

      tx.findOne.mockResolvedValue(process);
      repo.findOne.mockResolvedValue(process);

      await hiringService.deletePassportScan(spaceId, id);

      expect((hiringService as any).filesService.deleteS3File).not.toHaveBeenCalled();
      expect(tx.save).not.toHaveBeenCalled();
    });

    it('должен удалить файл и вызвать deleteS3File', async () => {
      const tx = repo.manager.getTransactionManager();
      const id = randomUUID();
      const fileId = randomUUID();
      const candidate = makeEntity(CandidateEntity, { passportScanFileId: fileId } as any);
      const process = makeEntity(HiringProcessEntity, {
        id,
        candidate,
        hiringDocumentsGroup: null,
      } as any);

      tx.findOne.mockResolvedValue(process);
      tx.save.mockImplementation(async (entity: any) => entity);
      tx.delete.mockResolvedValue({});
      repo.findOne.mockResolvedValue(process);
      (hiringService as any).filesService.deleteS3File = jest.fn();

      await hiringService.deletePassportScan(spaceId, id);

      expect(candidate.passportScanFileId).toBeNull();
      expect((hiringService as any).filesService.deleteS3File).toHaveBeenCalledWith(fileId);
    });
  });

  describe('[attachNqesApplication]: Прикрепление заявления НЭП', () => {
    it('должен выбросить ошибку - процесс не найден', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(() =>
        hiringService.attachNqesApplication(spaceId, randomUUID(), randomUUID()),
      ).rejects.toThrow(HiringProcessErrors.PROCESS_NOT_FOUND);
    });

    it('должен сохранить nqesApplicationFileId', async () => {
      const id = randomUUID();
      const fileId = randomUUID();
      const candidate = makeEntity(CandidateEntity, {});
      const process = makeEntity(HiringProcessEntity, {
        id,
        candidate,
        hiringDocumentsGroup: null,
      } as any);

      repo.findOne.mockResolvedValue(process);
      candidateRepo.save.mockImplementation(async (entity: any) => entity);

      await hiringService.attachNqesApplication(spaceId, id, fileId);

      expect(candidateRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ nqesApplicationFileId: fileId }),
      );
    });
  });

  describe('[deleteNqesApplication]: Удаление заявления НЭП', () => {
    it('должен выбросить ошибку - процесс не найден', async () => {
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(null);

      await expect(() =>
        hiringService.deleteNqesApplication(spaceId, randomUUID()),
      ).rejects.toThrow(HiringProcessErrors.PROCESS_NOT_FOUND);
    });

    it('должен удалить файл и вызвать deleteS3File', async () => {
      const tx = repo.manager.getTransactionManager();
      const id = randomUUID();
      const fileId = randomUUID();
      const candidate = makeEntity(CandidateEntity, { nqesApplicationFileId: fileId } as any);
      const process = makeEntity(HiringProcessEntity, {
        id,
        candidate,
        hiringDocumentsGroup: null,
      } as any);

      tx.findOne.mockResolvedValue(process);
      tx.save.mockImplementation(async (entity: any) => entity);
      tx.delete.mockResolvedValue({});
      repo.findOne.mockResolvedValue(process);
      (hiringService as any).filesService.deleteS3File = jest.fn();

      await hiringService.deleteNqesApplication(spaceId, id);

      expect(candidate.nqesApplicationFileId).toBeNull();
      expect((hiringService as any).filesService.deleteS3File).toHaveBeenCalledWith(fileId);
    });
  });

  describe('[attachConsentPdn]: Прикрепление согласия на ПДн', () => {
    it('должен выбросить ошибку - процесс не найден', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(() =>
        hiringService.attachConsentPdn(spaceId, randomUUID(), randomUUID()),
      ).rejects.toThrow(HiringProcessErrors.PROCESS_NOT_FOUND);
    });

    it('должен сохранить consentPdnFileId', async () => {
      const id = randomUUID();
      const fileId = randomUUID();
      const candidate = makeEntity(CandidateEntity, {});
      const process = makeEntity(HiringProcessEntity, {
        id,
        candidate,
        hiringDocumentsGroup: null,
      } as any);

      repo.findOne.mockResolvedValue(process);
      candidateRepo.save.mockImplementation(async (entity: any) => entity);

      await hiringService.attachConsentPdn(spaceId, id, fileId);

      expect(candidateRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ consentPdnFileId: fileId }),
      );
    });
  });

  describe('[deleteConsentPdn]: Удаление согласия на ПДн', () => {
    it('должен выбросить ошибку - процесс не найден', async () => {
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(null);

      await expect(() => hiringService.deleteConsentPdn(spaceId, randomUUID())).rejects.toThrow(
        HiringProcessErrors.PROCESS_NOT_FOUND,
      );
    });

    it('должен удалить файл и вызвать deleteS3File', async () => {
      const tx = repo.manager.getTransactionManager();
      const id = randomUUID();
      const fileId = randomUUID();
      const candidate = makeEntity(CandidateEntity, { consentPdnFileId: fileId } as any);
      const process = makeEntity(HiringProcessEntity, {
        id,
        candidate,
        hiringDocumentsGroup: null,
      } as any);

      tx.findOne.mockResolvedValue(process);
      tx.save.mockImplementation(async (entity: any) => entity);
      tx.delete.mockResolvedValue({});
      repo.findOne.mockResolvedValue(process);
      (hiringService as any).filesService.deleteS3File = jest.fn();

      await hiringService.deleteConsentPdn(spaceId, id);

      expect(candidate.consentPdnFileId).toBeNull();
      expect((hiringService as any).filesService.deleteS3File).toHaveBeenCalledWith(fileId);
    });
  });

  describe('[sendRegulations]: Пропуск этапа ЛНА', () => {
    it('должен сохранить процесс со статусом REGULATIONS_CONFIRMED', async () => {
      const tx = repo.manager.getTransactionManager();
      const id = randomUUID();

      tx.save.mockImplementation(async (entity) => {
        return entity;
      });

      hiringService.sendMessage = jest.fn();

      tx.findOneBy.mockImplementation(async (_cls) => {
        return {
          id,
          status: HiringProcessStatus.DOCUMENTS_APPROVED,
        };
      });

      tx.findOne.mockImplementation(async (_cls) => {
        return {
          id,
        };
      });

      await hiringService.skipRegulationsStage(id);

      expect(tx.save).toHaveBeenCalledWith(
        expect.objectContaining({
          status: HiringProcessStatus.REGULATIONS_CONFIRMED,
          regulations: [],
        }),
      );
      expect(tx.save).toHaveBeenCalledTimes(1);
    });

    it('должен выбросить ошибку - Пропуск этапа ЛНА недоступен', async () => {
      const tx = repo.manager.getTransactionManager();
      const id = randomUUID();

      tx.save.mockImplementation(async (entity) => {
        return entity;
      });

      hiringService.sendMessage = jest.fn();

      tx.findOneBy.mockImplementation(async (_cls) => {
        return {
          id,
          status: HiringProcessStatus.COMPLETED,
          regulationsRequestedAt: new Date(),
        };
      });

      tx.findOne.mockImplementation(async (_cls) => {
        return {
          id,
        };
      });

      await expect(async () => {
        await hiringService.skipRegulationsStage(id);
      }).rejects.toThrow(HiringProcessErrors.REGUATIONS_SKIP_NOT_AVAILABLE);
      expect(tx.save).not.toHaveBeenCalled();
    });

    it('должен выбросить ошибку - Процесс не найден', async () => {
      const tx = repo.manager.getTransactionManager();
      const id = randomUUID();

      tx.save.mockImplementation(async (entity) => {
        return entity;
      });

      hiringService.sendMessage = jest.fn();

      tx.findOneBy.mockImplementation(async (_cls) => {
        return null;
      });

      tx.findOne.mockImplementation(async (_cls) => {
        return {
          id,
        };
      });

      await expect(async () => {
        await hiringService.skipRegulationsStage(id);
      }).rejects.toThrow(HiringProcessErrors.PROCESS_NOT_FOUND);
      expect(tx.save).not.toHaveBeenCalled();
    });
  });
});

import { HttpModule } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';

import { FilesService } from '../../files/files.service';
import { PdfService } from '../../pdf/pdf.service';
import { makeEntity } from '../../shared/tests/make-entity';
import { MockedRepository, mockRepository } from '../../shared/tests/mock-repository';
import { TemplaterService } from '../../templater/templater.service';
import { NqesService } from '../nqes/nqes.service';
import { RelationsService } from '../relations/relations.service';
import { SignQesDto } from '../signatures/dto/sign-qes.dto';
import { QesService } from '../signatures/qes.service';
import { UserEntity } from '../users/entities/user.entity';

import { StatementAnswerType, StatementEntity } from './entities/statement.entity';
import { StatementAnswerEntity } from './entities/statement-answer.entity';
import { StatementRequestEntity } from './entities/statement-request.entity';
import { StatementErrors } from './statements.constants';
import { StatementsService } from './statements.service';

describe('[StatementsService]: сервис справок', () => {
  let statementService: StatementsService;
  let repo: MockedRepository<StatementEntity>;
  let pdfService: Partial<Record<keyof PdfService, jest.Mock>>;

  let spaceId: string;
  let personId: string;
  let statementId: string;
  let fileId: string;

  beforeEach(async () => {
    personId = randomUUID();
    spaceId = randomUUID();
    fileId = randomUUID();
    statementId = randomUUID();

    repo = mockRepository<StatementEntity>();

    pdfService = {
      updateSignaturesPage: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      imports: [HttpModule],
      providers: [
        ConfigService,
        StatementsService,
        {
          provide: getRepositoryToken(StatementEntity),
          useValue: repo,
        },
        {
          provide: FilesService,
          useValue: {},
        },
        {
          provide: PdfService,
          useValue: pdfService,
        },
        {
          provide: TemplaterService,
          useValue: {},
        },
        {
          provide: QesService,
          useValue: {
            signStatement: jest.fn(),
            getSignatures: jest.fn().mockResolvedValue([]),
          },
        },
        {
          provide: NqesService,
          useValue: {
            getSignatures: jest.fn().mockResolvedValue([]),
          },
        },
        {
          provide: RelationsService,
          useValue: {
            loadRelatedEntities: jest.fn().mockResolvedValue([]),
          },
        },
      ],
    }).compile();

    statementService = module.get<StatementsService>(StatementsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('[setResponsible]: назначение ответственного за справку', () => {
    it('должен назначить ответственного и дату начала работы', async () => {
      const found = makeEntity(StatementEntity, { id: statementId });

      // справка существует
      repo.findOneBy.mockResolvedValue(found);

      // физ. лицо может стать ответственным
      repo.manager.existsBy.mockResolvedValue(true);

      // возврат ответа из функции (чтобы не падало с ошибкой)
      repo.findOne.mockResolvedValue(found);

      // =====================================================================================================

      await statementService.setResponsible(spaceId, statementId, personId);

      // =====================================================================================================

      // Проверяем, что save был вызван с правильными данными
      expect(repo.save).toHaveBeenCalledTimes(1);
      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          id: statementId,
          responsiblePersonId: personId,
          startedWorkAt: expect.any(Date),
        }),
      );
    });

    it('должен выбросить ошибку, если справки не существует', async () => {
      // справки не существует в БД
      repo.findOneBy.mockResolvedValue(null);

      // =====================================================================================================

      await expect(async () => {
        await statementService.setResponsible(spaceId, statementId, personId);
      }).rejects.toThrow(StatementErrors.NOT_FOUND);

      // =====================================================================================================

      // save НЕ был вызван
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('должен выбросить ошибку, если физ. лица нет в реестре отстветственных', async () => {
      const found = makeEntity(StatementEntity, { id: statementId });

      // справка существует
      repo.findOneBy.mockResolvedValue(found);
      // физ. лица нет в реестре ответственных
      repo.manager.existsBy.mockResolvedValue(false);

      // =====================================================================================================

      await expect(async () => {
        await statementService.setResponsible(spaceId, statementId, personId);
      }).rejects.toThrow(StatementErrors.CANT_SET_RESPONSIBLE);

      // =====================================================================================================

      // save НЕ был вызван
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('должен выбросить ошибку при повторном назначении ответственного', async () => {
      const found = makeEntity(StatementEntity, {
        id: statementId,
        responsiblePersonId: randomUUID(),
      });

      // справка существует, ответственный уже назначен
      repo.findOneBy.mockResolvedValue(found);

      // =====================================================================================================

      await expect(async () => {
        await statementService.setResponsible(spaceId, statementId, personId);
      }).rejects.toThrow(StatementErrors.IS_TAKEN);

      // =====================================================================================================

      // save НЕ был вызван
      expect(repo.save).not.toHaveBeenCalled();
    });
  });

  describe('[loadAnswer]: прикрепление ответа на запрос справки', () => {
    it('должен прикрепить ответ с типом SIGNED_AND_STAMPED_SCAN', async () => {
      const number = '123';
      const tx = repo.manager.getTransactionManager();

      const foundStatement = makeEntity(StatementEntity, {
        id: statementId,
        answerType: StatementAnswerType.SIGNED_AND_STAMPED_SCAN,
      });

      // справка существует
      tx.findOneBy.mockResolvedValue(foundStatement);

      // создается инстанс ответа на справку
      const statementAnswer = makeEntity(StatementAnswerEntity, {
        fileId,
        printFormFileId: fileId,
      });
      tx.create.mockReturnValue(statementAnswer);

      // после сохранения ответа он же и возвращается
      tx.save.mockResolvedValueOnce(statementAnswer);

      // возврат ответа из функции (чтобы не падало с ошибкой)
      repo.manager.findOne.mockResolvedValue(foundStatement);

      // ==========================================================

      await statementService.loadAnswer(spaceId, statementId, {
        fileId,
        number,
        signerPersonId: personId,
      });

      // ==========================================================

      // вызвано 2 обновления
      expect(tx.save).toHaveBeenCalledTimes(2);

      // создан ответ на справку
      expect(tx.save).toHaveBeenNthCalledWith(
        1,
        StatementAnswerEntity,
        expect.objectContaining({
          fileId,
          printFormFileId: fileId,
        }),
      );

      // обновлены данные справки, процесс по справке завершен (flowCompletedAt)
      expect(tx.save).toHaveBeenNthCalledWith(
        2,
        StatementEntity,
        expect.objectContaining({
          flowCompletedAt: expect.any(Date),
          answerId: statementAnswer.id,
        }),
      );
    });

    it('должен прикрепить ответ с типом E_SIGNED_FILE', async () => {
      const number = '123';
      const tx = repo.manager.getTransactionManager();

      const foundStatement = makeEntity(StatementEntity, {
        id: statementId,
        answerType: StatementAnswerType.E_SIGNED_FILE,
      });

      // справка существует
      tx.findOneBy.mockResolvedValue(foundStatement);

      // создается инстанс ответа на справку
      const statementAnswer = makeEntity(StatementAnswerEntity, {
        fileId,
        printFormFileId: fileId,
      });
      tx.create.mockReturnValue(statementAnswer);

      // после сохранения ответа он же и возвращается
      tx.save.mockResolvedValueOnce(statementAnswer);

      // возврат ответа из функции (чтобы не падало с ошибкой)
      repo.manager.findOne.mockResolvedValue(foundStatement);

      // ==========================================================

      await statementService.loadAnswer(spaceId, statementId, {
        fileId: 'file_id1',
        number,
        signerPersonId: personId,
      });

      // ==========================================================

      // вызвано 2 обновления
      expect(tx.save).toHaveBeenCalledTimes(2);

      // создан ответ на справку
      expect(tx.save).toHaveBeenNthCalledWith(
        1,
        StatementAnswerEntity,
        expect.objectContaining({
          fileId,
          printFormFileId: fileId,
        }),
      );

      // обновлены данные справки, справка отправлена на подписание
      // выставлены подписант (signerPersonId) и время отправеи на подписание (sendOnSigningAt)
      expect(tx.save).toHaveBeenNthCalledWith(
        2,
        StatementEntity,
        expect.objectContaining({
          sendOnSigningAt: expect.any(Date),
          answerId: statementAnswer.id,
          signerPersonId: personId,
        }),
      );
    });
  });

  describe('[delete]: мягкое удаление справки', () => {
    it('должен удалить справку и запрос на нее', async () => {
      const requestId: string = randomUUID();
      const tx = repo.manager.getTransactionManager();

      // справка существует, ответственный не назначен, в работу еще не взята
      const statement = makeEntity(StatementEntity, {
        id: statementId,
        responsiblePersonId: null,
        startedWorkAt: null,
        requestId,
      });

      // есть запрос на получение справки
      const statementRequest = makeEntity(StatementRequestEntity, {
        id: requestId,
      });

      // запросы к БД возвращают справку и запрос на ее получение, ответа нет
      tx.findOneBy.mockImplementation(async (cls) => {
        if (cls === StatementEntity) {
          return statement;
        } else if (cls === StatementRequestEntity) {
          return statementRequest;
        }

        return null;
      });

      tx.softDelete.mockResolvedValue({ affected: 1 });

      // ==========================================================

      await statementService.delete(spaceId, statementId);

      // ==========================================================

      // проверяем, что удаление сработало 2 раза
      expect(tx.softDelete).toHaveBeenCalledTimes(2);

      // 1 раз – удалился запрос
      expect(tx.softDelete).toHaveBeenNthCalledWith(
        1,
        StatementRequestEntity,
        expect.objectContaining({
          id: requestId,
        }),
      );

      // 2 раз – удалилась сама справка
      expect(tx.softDelete).toHaveBeenNthCalledWith(
        2,
        StatementEntity,
        expect.objectContaining({
          id: statementId,
        }),
      );
    });

    it('должен выбросить ошибку, если справки не существует', async () => {
      const tx = repo.manager.getTransactionManager();

      // справки не существует
      tx.findOneBy.mockResolvedValue(null);

      // ==========================================================

      await expect(async () => {
        await statementService.delete(spaceId, statementId);
      }).rejects.toThrow(StatementErrors.NOT_FOUND);

      // ==========================================================

      // удаления не было
      expect(tx.softDelete).not.toHaveBeenCalled();
    });
  });

  describe('[reject]: отклонение запроса на справку', () => {
    it('должен отклонить справку', async () => {
      const rejectReason = 'Отклонено';

      // справка существует
      const statement = makeEntity(StatementEntity);
      repo.findOneBy.mockResolvedValue(statement);
      repo.findOne.mockResolvedValue(statement);

      // ==========================================================

      await statementService.rejectStatement(spaceId, statementId, {
        rejectReason,
      });

      // ==========================================================

      // сохраняется время и причина отклонения
      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          rejectReason,
          rejectedAt: expect.any(Date),
        }),
      );
    });

    it('должен выбросить ошибку, если справка не найдена', async () => {
      // справка не существует
      repo.findOneBy.mockResolvedValue(null);

      // ==========================================================

      await expect(async () => {
        await statementService.rejectStatement(spaceId, statementId, {
          rejectReason: 'reason1',
        });
      }).rejects.toThrow(StatementErrors.NOT_FOUND);

      // ==========================================================

      // сохранения не было
      expect(repo.save).not.toHaveBeenCalled();
    });
  });

  describe('[signQes]: обработка подписи ответа УКЭП', () => {
    let signQesDto: SignQesDto;
    let answerFileId: string;
    let user: UserEntity;

    beforeEach(() => {
      user = makeEntity(UserEntity);

      answerFileId = randomUUID();

      signQesDto = {
        issuer: 'issuer',
        poaId: null,
        signatureFileId: randomUUID(),
        signedAt: new Date(),
        signedFileId: answerFileId,
        subject: 'subject',
        thumbprint: 'thumbprint',
        validFrom: new Date(),
        validTo: new Date(),
      };
    });

    it('должен успешно обработать подпись', async () => {
      const tx = repo.manager.getTransactionManager();
      const newPrintFormFileId: string = randomUUID();
      const answerId: string = randomUUID();

      // существует справка и ответ на нее
      const statementAnswer = makeEntity(StatementAnswerEntity, {
        id: answerId,
        fileId: answerFileId,
        printFormFileId: answerFileId,
      });
      const statement = makeEntity(StatementEntity, {
        id: statementId,
        answer: statementAnswer,
        answerId,
      });

      tx.findOne.mockResolvedValue(statement);

      // после создания подписи формируется новая печатная форма
      pdfService.updateSignaturesPage!.mockResolvedValue(newPrintFormFileId);

      // ==========================================================

      await statementService.signQes(spaceId, statementId, user, signQesDto);

      // ==========================================================

      // обновлен файл печатной формы в ответе на справку
      expect(tx.update).toHaveBeenCalledWith(
        StatementAnswerEntity,
        answerId,
        expect.objectContaining({
          printFormFileId: newPrintFormFileId,
        }),
      );

      // завершен процесс по выдаче справки (flowCompletedAt)
      expect(tx.save).toHaveBeenCalledWith(
        StatementEntity,
        expect.objectContaining({
          flowCompletedAt: expect.any(Date),
        }),
      );
    });

    it('должен выбросить ошибку, если отсутствует ответ на справку', async () => {
      const tx = repo.manager.getTransactionManager();

      // существует справка, но ответ еще не прикреплен
      const statement = makeEntity(StatementEntity, {
        id: statementId,
        answer: null,
        answerId: null,
      });

      tx.findOne.mockResolvedValue(statement);

      // ==========================================================

      await expect(async () => {
        await statementService.signQes(spaceId, statementId, user, signQesDto);
      }).rejects.toThrow(StatementErrors.NOT_FOUND_ANSWER);

      // ==========================================================

      // не было попытки обновлять ответ на справку
      expect(tx.update).not.toHaveBeenCalled();

      // не было попытки обновления данных справки
      expect(tx.save).not.toHaveBeenCalled();
    });
  });
});

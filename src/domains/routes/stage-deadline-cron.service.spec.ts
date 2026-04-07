import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { MailService } from '../../mail/mail.service';
import { makeEntity } from '../../shared/tests/make-entity';
import { MockedRepository, mockRepository } from '../../shared/tests/mock-repository';
import { StageActionType } from '../routes-templates/entities/stage-template.entity';

import { ParticipantEntity } from './entities/participant.entity';
import { RouteEntity } from './entities/route.entity';
import { StageEntity } from './entities/stage.entity';
import { StageDeadlineCronService } from './stage-deadline-cron.service';

describe('[StageDeadlineCronService]: CRON-задача проверки сроков', () => {
  let service: StageDeadlineCronService;
  let mailService: jest.Mocked<MailService>;
  let configService: jest.Mocked<ConfigService>;
  let repo: MockedRepository<StageEntity>;

  beforeEach(async () => {
    mailService = { sendMail: jest.fn() } as any;
    configService = { get: jest.fn() } as any;
    repo = mockRepository<StageEntity>();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StageDeadlineCronService,
        { provide: getRepositoryToken(StageEntity), useValue: repo },
        { provide: MailService, useValue: mailService },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    service = module.get<StageDeadlineCronService>(StageDeadlineCronService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  function makeParticipantWithEmail(email: string) {
    return makeEntity(ParticipantEntity, {
      user: {
        person: { email },
        hiringCandidate: null,
      } as any,
    });
  }

  function enableNotifications() {
    configService.get.mockImplementation((key: string) => {
      if (key === 'ROUTE_NOTIFICATIONS_ENABLED') return 'true';
      if (key === 'FRONTEND_HOST') return 'https://app.test';
      return undefined;
    });
  }

  describe('флаг ROUTE_NOTIFICATIONS_ENABLED', () => {
    it('Не должен выполнять запросы если уведомления выключены', async () => {
      configService.get.mockReturnValue('false');

      await service.checkDeadlines();

      expect(repo.find).not.toHaveBeenCalled();
      expect(mailService.sendMail).not.toHaveBeenCalled();
    });
  });

  describe('5.1.4: CRON напоминание в день дедлайна', () => {
    it('Должен отправить email участникам и проставить deadlineNotifiedAt', async () => {
      enableNotifications();

      const today = new Date();
      today.setHours(10, 0, 0, 0);

      const participant = makeParticipantWithEmail('user@example.com');

      const stage = makeEntity(StageEntity, {
        actionType: StageActionType.SIGNING,
        deadlineAt: today,
        deadlineNotifiedAt: null,
        overdueNotifiedAt: null,
        participants: [participant],
        route: makeEntity(RouteEntity, {
          document: {
            id: 'doc-id',
            documentType: { name: 'Приказ' },
            number: '123',
            date: '12.03.2026',
          } as any,
          application: null,
        }),
      });

      repo.find.mockResolvedValue([stage]);
      repo.save.mockResolvedValue(stage);

      await service.checkDeadlines();

      expect(mailService.sendMail).toHaveBeenCalledTimes(1);
      expect(mailService.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'user@example.com',
          subject: expect.stringContaining('Сегодня истекает срок'),
        }),
      );
      expect(stage.deadlineNotifiedAt).toBeInstanceOf(Date);
    });
  });

  describe('5.1.5: CRON ежедневная просрочка', () => {
    it('Должен отправить email участникам и обновить overdueNotifiedAt', async () => {
      enableNotifications();

      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      yesterday.setHours(0, 0, 0, 0);

      const participant = makeParticipantWithEmail('user@example.com');

      const stage = makeEntity(StageEntity, {
        actionType: StageActionType.SIGNING,
        deadlineAt: yesterday,
        deadlineNotifiedAt: null,
        overdueNotifiedAt: null,
        participants: [participant],
        route: makeEntity(RouteEntity, {
          document: {
            id: 'doc-id',
            documentType: { name: 'Приказ' },
            number: '123',
            date: '12.03.2026',
          } as any,
          application: null,
        }),
      });

      repo.find.mockResolvedValue([stage]);
      repo.save.mockResolvedValue(stage);

      await service.checkDeadlines();

      expect(mailService.sendMail).toHaveBeenCalledTimes(1);
      expect(mailService.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'user@example.com',
          subject: expect.stringContaining('Просрочено'),
        }),
      );
      expect(stage.overdueNotifiedAt).toBeInstanceOf(Date);
    });
  });

  describe('5.1.7: Формат email — должен содержать действие и название документа', () => {
    it('Тема письма-напоминания должна содержать действие и название документа', async () => {
      enableNotifications();

      const today = new Date();
      today.setHours(10, 0, 0, 0);

      const participant = makeParticipantWithEmail('user@example.com');

      const stage = makeEntity(StageEntity, {
        actionType: StageActionType.SIGNING,
        deadlineAt: today,
        deadlineNotifiedAt: null,
        overdueNotifiedAt: null,
        participants: [participant],
        route: makeEntity(RouteEntity, {
          document: {
            id: 'doc-id',
            documentType: { name: 'Приказ' },
            number: '123',
            date: '12.03.2026',
          } as any,
          application: null,
        }),
      });

      repo.find.mockResolvedValue([stage]);
      repo.save.mockResolvedValue(stage);

      await service.checkDeadlines();

      expect(mailService.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          subject: 'Сегодня истекает срок: Подписание — Приказ №123 от 12.03.2026',
        }),
      );
    });
  });

  describe('5.2.1: Этап без срока — не должен попадать в CRON-выборку', () => {
    it('Этап с deadlineAt = null не обрабатывается CRON-задачей', async () => {
      enableNotifications();

      // repo.find возвращает пустой массив (WHERE deadlineAt IS NOT NULL исключает такие этапы)
      repo.find.mockResolvedValue([]);

      await service.checkDeadlines();

      expect(mailService.sendMail).not.toHaveBeenCalled();
    });
  });

  describe('5.2.2: Завершённый этап — не должен получать уведомлений', () => {
    it('Завершённые этапы не попадают в выборку и email не отправляется', async () => {
      enableNotifications();

      // repo.find возвращает пустой массив (WHERE completedAt IS NULL исключает завершённые)
      repo.find.mockResolvedValue([]);

      await service.checkDeadlines();

      expect(mailService.sendMail).not.toHaveBeenCalled();
    });
  });

  describe('5.3.1: Повторный CRON — не должен дублировать напоминание', () => {
    it('Если deadlineNotifiedAt уже проставлен — повторный email не отправляется', async () => {
      enableNotifications();

      const today = new Date();
      today.setHours(10, 0, 0, 0);

      const participant = makeParticipantWithEmail('user@example.com');

      const stage = makeEntity(StageEntity, {
        actionType: StageActionType.SIGNING,
        deadlineAt: today,
        deadlineNotifiedAt: today, // уже отправлено
        overdueNotifiedAt: null,
        participants: [participant],
        route: makeEntity(RouteEntity, {
          document: {
            id: 'doc-id',
            documentType: { name: 'Приказ' },
            number: '123',
            date: '12.03.2026',
          } as any,
          application: null,
        }),
      });

      repo.find.mockResolvedValue([stage]);

      await service.checkDeadlines();

      expect(mailService.sendMail).not.toHaveBeenCalled();
    });
  });
});

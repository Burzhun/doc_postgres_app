import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EntityManager } from 'typeorm';

import { MailService } from '../../mail/mail.service';
import { makeEntity } from '../../shared/tests/make-entity';
import {
  createMockEntityManager,
  MockedEntityManager,
  MockedRepository,
  mockRepository,
} from '../../shared/tests/mock-repository';
import { ApplicationEntity } from '../applications/entities/application.entity';
import { DepartmentEntity } from '../departments/entities/department.entity';
import {
  CreateRouteStageFromTemplateDto,
  DocumentStageType,
} from '../documents/dto/create-documents-group.dto';
import { DocumentEntity, DocumentStatus } from '../documents/entities/document.entity';
import { EmployeeEntity } from '../employees/entities/employee.entity';
import { OrganizationEntity } from '../organizations/entities/organization.entity';
import { PersonEntity } from '../people/entities/person.entity';
import { ProductionCalendarService } from '../production-calendars/production-calendars.service';
import { RouteTemplateEntity } from '../routes-templates/entities/route-template.entity';
import {
  StageActionType,
  StageDeadlineType,
  StageTemplateEntity,
  StageType,
} from '../routes-templates/entities/stage-template.entity';

import { ParticipantEntity } from './entities/participant.entity';
import { RouteEntity } from './entities/route.entity';
import { StageEntity } from './entities/stage.entity';
import { RouteErrors } from './routes.constats';
import { RoutesService } from './routes.service';

describe('[RoutesService]: сервис маршрутов', () => {
  let routesService: RoutesService;
  let mailService: jest.Mocked<MailService>;
  let configService: jest.Mocked<ConfigService>;
  let productionCalendarService: jest.Mocked<ProductionCalendarService>;
  let repo: MockedRepository<StageEntity>;

  let em: jest.Mocked<EntityManager>;

  beforeEach(async () => {
    mailService = {
      sendMail: jest.fn(),
    } as any;

    configService = {
      get: jest.fn(),
    } as any;

    productionCalendarService = {
      getPeriodEnd: jest.fn(),
    } as any;

    repo = mockRepository<StageEntity>();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RoutesService,
        {
          provide: getRepositoryToken(StageEntity),
          useValue: repo,
        },
        {
          provide: MailService,
          useValue: mailService,
        },
        {
          provide: ConfigService,
          useValue: configService,
        },
        {
          provide: ProductionCalendarService,
          useValue: productionCalendarService,
        },
      ],
    }).compile();

    routesService = module.get<RoutesService>(RoutesService);

    em = createMockEntityManager();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('[sendStageNotifications]: уведомления по этапу', () => {
    it('Должен ничего не отправлять, если уведомления выключены', async () => {
      configService.get.mockImplementation((key: string) => {
        if (key === 'ROUTE_NOTIFICATIONS_ENABLED') return 'false';
        return undefined;
      });

      const document = makeEntity(DocumentEntity, { id: 'doc-id' });

      const participant = makeEntity(ParticipantEntity, {
        user: {
          person: { email: 'user@example.com' },
          hiringCandidate: null,
        },
      });

      const stage = makeEntity(StageEntity, {
        actionType: StageActionType.SIGNING,
        participants: [participant],
      });

      await routesService.sendStageNotifications(document, stage);

      expect(mailService.sendMail).not.toHaveBeenCalled();
    });

    it('Должен отправить письмо участнику для документа', async () => {
      configService.get.mockImplementation((key: string) => {
        if (key === 'ROUTE_NOTIFICATIONS_ENABLED') return 'true';
        if (key === 'FRONTEND_HOST') return 'https://frontend.test';
        return undefined;
      });

      const document = makeEntity(DocumentEntity, { id: 'doc-id', creatorId: 'creatorId1' });

      const participant = makeEntity(ParticipantEntity, {
        user: {
          person: { email: 'user@example.com' },
          hiringCandidate: null,
        },
      });

      const stage = makeEntity(StageEntity, {
        actionType: StageActionType.SIGNING,
        participants: [participant],
      });

      await routesService.sendStageNotifications(document, stage);

      expect(mailService.sendMail).toHaveBeenCalledTimes(1);
      expect(mailService.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'user@example.com',
          subject: 'Необходимо действие в КЭДО',
          text: expect.stringContaining('От Вас ожидается подпись документа'),
        }),
      );
    });

    it('Должен отправить письмо участнику для заявления', async () => {
      configService.get.mockImplementation((key: string) => {
        if (key === 'ROUTE_NOTIFICATIONS_ENABLED') return 'true';
        if (key === 'FRONTEND_HOST') return 'https://frontend.test';
        return undefined;
      });

      const application = makeEntity(ApplicationEntity, { id: 'app-id' });

      const participant = makeEntity(ParticipantEntity, {
        user: {
          person: { email: 'user@example.com' },
          hiringCandidate: null,
        },
      });

      const stage = makeEntity(StageEntity, {
        actionType: StageActionType.SIGNING,
        participants: [participant],
      });

      await routesService.sendStageNotifications(application, stage);

      expect(mailService.sendMail).toHaveBeenCalledTimes(1);
      expect(mailService.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'user@example.com',
          text: expect.stringContaining('От Вас ожидается подпись заявления'),
        }),
      );
    });

    it('Не должен отправлять письма, если не удалось сформировать сообщение', async () => {
      configService.get.mockImplementation((key: string) => {
        if (key === 'ROUTE_NOTIFICATIONS_ENABLED') return 'true';
        if (key === 'FRONTEND_HOST') return 'https://frontend.test';
        return undefined;
      });

      const document = makeEntity(DocumentEntity, { id: 'doc-id' });

      const participant = makeEntity(ParticipantEntity, {
        user: {
          person: { email: 'user@example.com' },
          hiringCandidate: null,
        },
      });

      const stage = makeEntity(StageEntity, { participants: [participant] });

      await routesService.sendStageNotifications(document, stage);

      expect(mailService.sendMail).not.toHaveBeenCalled();
    });
  });

  describe('[getStageParticipantsList]: определение участников', () => {
    it('Должен вернуть список участников как есть, если тип PERSON', async () => {
      const stageDto: any = {
        participantSelect: DocumentStageType.PERSON,
        participants: ['user1', 'user2'],
      };

      const result = await routesService.getStageParticipantsList(stageDto, em as EntityManager);

      expect(result).toEqual(['user1', 'user2']);
      expect(em.find).not.toHaveBeenCalled();
    });

    it('Должен вернуть список пользователей по организации', async () => {
      const stageDto: any = {
        participantSelect: DocumentStageType.ORGANIZATION,
        participants: ['org-id'],
      };

      const employees: Partial<EmployeeEntity>[] = [
        {
          person: {
            user: { id: 'user1' },
          } as any,
        },
        {
          person: {
            user: { id: 'user2' },
          } as any,
        },
      ];

      (em.find as jest.Mock).mockResolvedValue(employees);

      const result = await routesService.getStageParticipantsList(stageDto, em as EntityManager);

      expect(em.find).toHaveBeenCalled();
      expect(result).toEqual(['user1', 'user2']);
    });

    it('Должен кинуть ошибку, если в организации нет сотрудников', async () => {
      const stageDto: any = {
        participantSelect: DocumentStageType.ORGANIZATION,
        participants: ['org-id'],
      };

      (em.find as jest.Mock).mockResolvedValue([]);

      await expect(
        routesService.getStageParticipantsList(stageDto, em as EntityManager),
      ).rejects.toThrow(new BadRequestException(RouteErrors.NO_EMPLOYEES));
    });

    it('Должен вернуть список пользователей по отделам', async () => {
      const stageDto: any = {
        participantSelect: DocumentStageType.DEPARTMENTS,
        participants: ['dep1', 'dep2'],
      };

      const employees: Partial<EmployeeEntity>[] = [
        {
          person: {
            user: { id: 'user1' },
          } as any,
        },
        {
          person: {
            user: { id: 'user2' },
          } as any,
        },
      ];

      (em.find as jest.Mock).mockResolvedValue(employees);

      const result = await routesService.getStageParticipantsList(stageDto, em as EntityManager);

      expect(em.find).toHaveBeenCalled();
      expect(result).toEqual(['user1', 'user2']);
    });

    it('Должен кинуть ошибку, если в отделах нет сотрудников', async () => {
      const stageDto: any = {
        participantSelect: DocumentStageType.DEPARTMENTS,
        participants: ['dep1', 'dep2'],
      };

      (em.find as jest.Mock).mockResolvedValue([]);

      await expect(
        routesService.getStageParticipantsList(stageDto, em as EntityManager),
      ).rejects.toThrow(new BadRequestException(RouteErrors.DEPARTMENT_NO_EMPLOYEES));
    });
  });

  describe('[completeStage]: завершение этапа', () => {
    it('Должен завершить маршрут, если этап последний (для документа)', async () => {
      const stage = makeEntity(StageEntity, { order: 1 });

      const document = makeEntity(DocumentEntity, {
        id: 'doc-id',
        route: makeEntity(RouteEntity, { stages: [stage] }),
      });

      const now = new Date('2024-01-01T00:00:00Z');

      const result = await routesService.completeStage(document, stage, now);

      expect(result).toBe(true);
      expect(document.flowCompletedAt).toEqual(now);
      expect(document.status).toBe(DocumentStatus.COMPLETED);
    });

    it('Должен запустить следующий этап, если он есть', async () => {
      const stage1 = makeEntity(StageEntity, { order: 1 });

      const stage2 = makeEntity(StageEntity, { order: 2 });

      const document = makeEntity(DocumentEntity, {
        id: 'doc-id',
        route: makeEntity(RouteEntity, { stages: [stage1, stage2] }),
      });

      const spy = jest.spyOn(routesService, 'sendStageNotifications').mockResolvedValue(undefined);

      const now = new Date('2024-01-01T00:00:00Z');

      const result = await routesService.completeStage(document, stage1, now);

      expect(result).toBe(false);
      expect(stage2.startedAt).toEqual(now);
      expect(document.flowCompletedAt).toBeUndefined();
      expect(spy).toHaveBeenCalledWith(document, stage2);
    });

    it('5.1.1: Расчёт deadlineAt для WORKING_DAYS — должен вычислить дату через ProductionCalendar', async () => {
      const stage1 = makeEntity(StageEntity, { order: 1 });
      const stage2 = makeEntity(StageEntity, {
        order: 2,
        deadlineType: StageDeadlineType.WORKING_DAYS,
        deadlineDays: 3,
      });

      const document = makeEntity(DocumentEntity, {
        id: 'doc-id',
        route: makeEntity(RouteEntity, { stages: [stage1, stage2] }),
      });

      jest.spyOn(routesService, 'sendStageNotifications').mockResolvedValue(undefined);

      const expectedDeadline = new Date('2026-03-20');
      productionCalendarService.getPeriodEnd.mockResolvedValue([{ date: '2026-03-20' }] as any);

      const now = new Date('2026-03-17T00:00:00Z');
      await routesService.completeStage(document, stage1, now);

      expect(productionCalendarService.getPeriodEnd).toHaveBeenCalledWith(expect.any(String), 3);
      expect(stage2.deadlineAt).toEqual(expectedDeadline);
    });

    it('5.1.2: Расчёт deadlineAt для FIXED_DATE — должен установить указанную дату', async () => {
      const fixedDate = new Date('2026-03-20');
      const stage1 = makeEntity(StageEntity, { order: 1 });
      const stage2 = makeEntity(StageEntity, {
        order: 2,
        deadlineType: StageDeadlineType.FIXED_DATE,
        deadlineDate: fixedDate,
      });

      const document = makeEntity(DocumentEntity, {
        id: 'doc-id',
        route: makeEntity(RouteEntity, { stages: [stage1, stage2] }),
      });

      jest.spyOn(routesService, 'sendStageNotifications').mockResolvedValue(undefined);

      const now = new Date('2026-03-17T00:00:00Z');
      await routesService.completeStage(document, stage1, now);

      expect(stage2.deadlineAt).toEqual(fixedDate);
      expect(productionCalendarService.getPeriodEnd).not.toHaveBeenCalled();
    });

    it('5.3.2: Ошибка ProductionCalendar — должен оставить deadlineAt = null', async () => {
      const stage1 = makeEntity(StageEntity, { order: 1 });
      const stage2 = makeEntity(StageEntity, {
        order: 2,
        deadlineType: StageDeadlineType.WORKING_DAYS,
        deadlineDays: 1,
      });

      const document = makeEntity(DocumentEntity, {
        id: 'doc-id',
        route: makeEntity(RouteEntity, { stages: [stage1, stage2] }),
      });

      jest.spyOn(routesService, 'sendStageNotifications').mockResolvedValue(undefined);
      productionCalendarService.getPeriodEnd.mockRejectedValue(new Error('Calendar unavailable'));

      const now = new Date('2026-03-14T00:00:00Z'); // пятница

      await routesService.completeStage(document, stage1, now);

      expect(stage2.deadlineAt).toBeNull();
    });
  });

  describe('[handleSetResponsible]: назначение ответственного', () => {
    it('Должен добавить ответственного во все этапы типа RESPONSIBLE и сохранить сущность', async () => {
      const userId = 'user-id';

      const currentStage = makeEntity(StageEntity, {
        type: StageType.RESPONSIBLE,
        actionType: StageActionType.SIGNING,
        responsibleEnabled: true,
        startedAt: new Date(),
        participants: [makeEntity(ParticipantEntity, { userId: 'other-user' })],
      });

      const responsibleStage1 = makeEntity(StageEntity, {
        type: StageType.RESPONSIBLE,
        participants: [],
      });

      const responsibleStage2 = makeEntity(StageEntity, {
        type: StageType.RESPONSIBLE,
        participants: [],
      });

      const document = makeEntity(DocumentEntity, {
        flowStartedAt: new Date(),
        route: makeEntity(RouteEntity, {
          stages: [currentStage, responsibleStage1, responsibleStage2],
        }),
      });

      const saveSpy = em.save as jest.Mock;

      await routesService.handleSetResponsible(document, userId, em as EntityManager);

      expect(responsibleStage1.participants).toHaveLength(1);
      expect(responsibleStage1.participants[0].userId).toBe(userId);
      expect(responsibleStage2.participants).toHaveLength(1);
      expect(responsibleStage2.participants[0].userId).toBe(userId);

      expect(saveSpy).toHaveBeenCalledWith(document);
    });

    it('Должен кинуть ошибку, если для текущего этапа запрещен ответственный', async () => {
      const userId = 'user-id';

      const currentStage = makeEntity(StageEntity, {
        type: StageType.RESPONSIBLE,
        responsibleEnabled: false,
        startedAt: new Date(),
        participants: [],
      });

      const document = makeEntity(DocumentEntity, {
        flowStartedAt: new Date(),
        route: makeEntity(RouteEntity, {
          stages: [currentStage],
        }),
      });

      await expect(
        routesService.handleSetResponsible(document, userId, em as EntityManager),
      ).rejects.toThrow(new BadRequestException(RouteErrors.RESPONSIBLE_NOT_ALLOWED));
    });

    it('Должен вернуть ошибку "Ошибка при назначении участников на этапе №N", если участник не найден', async () => {
      const document = makeEntity(DocumentEntity, { id: 'doc-id', spaceId: 'space-id' });

      const clientStages = [
        {
          order: 1,
          participantsIds: ['external-1'],
        } as any, // тип CreateDocumentStageFrom1cDto нам здесь не важен, т.к. упадём раньше createStages
      ];

      // em.findOneBy вернёт null ⇒ Promise.allSettled вернёт fulfilled с value = null,
      // а в сервисе сработает условие `!r.value` и кинется BadRequestException
      (em.findOneBy as jest.Mock).mockResolvedValue(null);

      await expect(
        routesService.createDocumentRouteFromSync1c(
          document,
          clientStages,
          em as unknown as EntityManager,
        ),
      ).rejects.toThrow('Ошибка при назначении участников на этапе №1');

      // убеждаемся, что маршрут не создавался
      expect(em.create).not.toHaveBeenCalledWith();
    });
  });
  describe('[handleCurrentStage]: обработка текущего этапа', () => {
    it('Должен кинуть ошибку, если текущий этап не найден', async () => {
      jest.spyOn<any, any>(routesService as any, 'getCurrentStage').mockReturnValue(null);

      const doc = makeEntity(DocumentEntity);

      await expect(
        routesService.handleCurrentStage(
          doc,
          'user-id',
          StageActionType.SIGNING,
          em as EntityManager,
        ),
      ).rejects.toThrow(new BadRequestException(RouteErrors.STAGE_NOT_DEFINED));

      expect(em.merge).not.toHaveBeenCalled();
      expect(em.save).not.toHaveBeenCalled();
    });

    it('Должен кинуть ошибку, если пользователь не в списке участников', async () => {
      const stage = makeEntity(StageEntity, {
        participants: [makeEntity(ParticipantEntity, { userId: 'other-user' })],
      });

      jest.spyOn<any, any>(routesService as any, 'getCurrentStage').mockReturnValue(stage);

      const doc = makeEntity(DocumentEntity);

      await expect(
        routesService.handleCurrentStage(
          doc,
          'user-id',
          StageActionType.SIGNING,
          em as EntityManager,
        ),
      ).rejects.toThrow(new BadRequestException('not in participants list'));

      expect(em.merge).not.toHaveBeenCalled();
      expect(em.save).not.toHaveBeenCalled();
    });

    it('Не должен ничего делать, если уже проставлен seenAt для RECEIVING', async () => {
      const participant = makeEntity(ParticipantEntity, {
        userId: 'user-id',
        seenAt: new Date(),
      });

      const stage = makeEntity(StageEntity, {
        participants: [participant],
      });

      jest.spyOn<any, any>(routesService as any, 'getCurrentStage').mockReturnValue(stage);

      const doc = makeEntity(DocumentEntity);

      await routesService.handleCurrentStage(
        doc,
        'user-id',
        StageActionType.RECEIVING,
        em as EntityManager,
      );

      expect(em.merge).not.toHaveBeenCalled();
      expect(em.save).not.toHaveBeenCalled();
    });

    it('Должен обновить участника, завершить этап и отправить событие 1С (документ)', async () => {
      const participant = makeEntity(ParticipantEntity, { userId: 'user-id' });

      const stage = makeEntity(StageEntity, {
        participants: [participant],
        actionType: StageActionType.SIGNING,
        responsibleEnabled: false,
      });

      const doc = makeEntity(DocumentEntity, {
        route: makeEntity(RouteEntity, { stages: [stage] }),
        spaceId: 'space-id',
        creatorId: 'creatorId1',
        externalId: 'ext-id',
      });

      jest.spyOn<any, any>(routesService as any, 'getCurrentStage').mockReturnValue(stage);
      jest.spyOn<any, any>(routesService as any, 'checkIfStageCompleted').mockReturnValue(true);

      const completeSpy = jest.spyOn(routesService, 'completeStage').mockResolvedValue(true);

      await routesService.handleCurrentStage(
        doc,
        'user-id',
        StageActionType.SIGNING,
        em as EntityManager,
      );

      expect(em.merge).toHaveBeenCalledWith(
        ParticipantEntity,
        participant,
        expect.objectContaining({ signedAt: expect.any(Date) }),
      );

      expect(completeSpy).toHaveBeenCalledWith(doc, stage, expect.any(Date));

      expect(em.save).toHaveBeenCalledWith(doc);
      expect((em.save as jest.Mock).mock.calls.some((call) => call.length === 2)).toBe(true);
    });

    it('Не должен завершать этап, если требуется ответственный и он не выставлен', async () => {
      const participant = makeEntity(ParticipantEntity, { userId: 'user-id' });

      const stage = makeEntity(StageEntity, {
        participants: [participant],
        actionType: StageActionType.SIGNING,
        responsibleEnabled: true,
      });

      const doc = makeEntity(DocumentEntity, {
        route: makeEntity(RouteEntity, { stages: [stage] }),
        responsibleId: null,
      });

      jest.spyOn<any, any>(routesService as any, 'getCurrentStage').mockReturnValue(stage);
      jest.spyOn<any, any>(routesService as any, 'checkIfStageCompleted').mockReturnValue(true);

      const completeSpy = jest.spyOn(routesService, 'completeStage');

      await routesService.handleCurrentStage(
        doc,
        'user-id',
        StageActionType.SIGNING,
        em as EntityManager,
      );

      expect(completeSpy).not.toHaveBeenCalled();
      expect(em.save).toHaveBeenCalledWith(doc);
    });

    it('Должен обновить участника по действию reject и не завершить этап', async () => {
      const rejectDate = new Date('2024-01-01');

      const participant = makeEntity(ParticipantEntity, { userId: 'user-id' });

      const stage = makeEntity(StageEntity, {
        participants: [participant],
        actionType: StageActionType.SIGNING,
        responsibleEnabled: false,
      });

      const doc = makeEntity(DocumentEntity, {
        route: makeEntity(RouteEntity, { stages: [stage] }),
        rejectedAt: rejectDate,
      });

      jest.spyOn<any, any>(routesService as any, 'getCurrentStage').mockReturnValue(stage);
      const completeSpy = jest.spyOn(routesService, 'completeStage');

      await routesService.handleCurrentStage(doc, 'user-id', 'reject', em as EntityManager);

      expect(em.merge).toHaveBeenCalledWith(
        ParticipantEntity,
        participant,
        expect.objectContaining({ rejectedAt: rejectDate }),
      );

      expect(completeSpy).not.toHaveBeenCalled();
      expect(em.save).toHaveBeenCalledWith(doc);
    });

    it('Должен создать событие 1С при завершении маршрута заявления', async () => {
      const participant = makeEntity(ParticipantEntity, { userId: 'user-id' });

      const stage = makeEntity(StageEntity, {
        participants: [participant],
        actionType: StageActionType.SIGNING,
        responsibleEnabled: false,
      });

      const application = makeEntity(ApplicationEntity, {
        route: makeEntity(RouteEntity, { stages: [stage] }),
        employeeId: 'emp-id',
        flowCompletedAt: new Date(),
      });

      jest.spyOn<any, any>(routesService as any, 'getCurrentStage').mockReturnValue(stage);
      jest.spyOn<any, any>(routesService as any, 'checkIfStageCompleted').mockReturnValue(true);
      const completeSpy = jest.spyOn(routesService, 'completeStage');

      // em.findOne = jest.fn();
      // em.findOne.mockImplementation();

      em.findOne.mockResolvedValue(
        makeEntity(EmployeeEntity, {
          id: 'emp-id',
          organization: makeEntity(OrganizationEntity, {
            id: 'organizationId',
            integrationId: '1c-id',
          }),
          department: makeEntity(DepartmentEntity, { id: 'departmentId' }),
          person: makeEntity(PersonEntity, { externalId: 'externalId2' }),
        }),
      );

      await routesService.handleCurrentStage(
        application,
        'user-id',
        StageActionType.SIGNING,
        em as EntityManager,
      );

      expect(completeSpy).toHaveBeenCalled();
      expect(em.findOne).toHaveBeenCalledWith(
        EmployeeEntity,
        expect.objectContaining({
          where: { id: application.employeeId },
        }),
      );

      expect(em.save).toHaveBeenCalledTimes(2);
      // expect((em.save as jest.Mock).mock.calls.some((call) => call.length === 2)).toBe(true);
    });
  });

  describe('[createRouteFromTemplate]: создание маршрута по шаблону', () => {
    it('Должен создать маршрут для документа через createStages', async () => {
      const routeTemplateId = 'tpl-id';
      const stageTemplateId = 'stage-tpl-1';

      const document = makeEntity(DocumentEntity, { id: 'doc-id' });

      const clientStages: CreateRouteStageFromTemplateDto[] = [
        {
          templateId: stageTemplateId,
          participants: ['dep1'],
          participantSelect: 0, // тип не важен, т.к. getStageParticipantsList замокан
        } as any,
      ];

      const dto: any = {
        routeTemplateId,
        stages: clientStages,
        em: em as unknown as EntityManager,
        document,
      };

      const routeStageTemplate = makeEntity(StageTemplateEntity, {
        id: stageTemplateId,
        order: 1,
        completeCondition: null,
        responsibleEnabled: false,
        canDeleteBeforeStageCompleted: false,
        type: StageType.EMPLOYER,
        actionType: StageActionType.REVIEW,
        signingType: null,
        placeholder: null,
        multipleSigners: false,
      });

      const routeTemplate = makeEntity(RouteTemplateEntity, {
        id: routeTemplateId,
        stages: [routeStageTemplate],
      });

      em.findOne.mockResolvedValue(routeTemplate);

      const participantsList = ['user-1', 'user-2'];

      const getStageParticipantsListSpy = jest
        .spyOn(routesService, 'getStageParticipantsList')
        .mockResolvedValue(participantsList as any);

      const createdStages = [
        makeEntity(StageEntity, { id: 'stage-1' }),
        makeEntity(StageEntity, { id: 'stage-2' }),
      ];

      const createStagesSpy = jest
        .spyOn(routesService, 'createStages')
        .mockResolvedValue(createdStages as any);

      const createdRoute = makeEntity(RouteEntity, {
        templateId: routeTemplateId,
        documentId: document.id,
        applicationId: undefined,
        stages: createdStages,
      });

      (em.create as jest.Mock).mockReturnValue(createdRoute);

      const result = await routesService.createRouteFromTemplate(dto);

      expect(em.findOne).toHaveBeenCalledWith(RouteTemplateEntity, {
        where: { id: routeTemplateId },
        relations: { stages: true },
      });

      expect(getStageParticipantsListSpy).toHaveBeenCalledWith(
        clientStages[0],
        em as unknown as EntityManager,
      );

      expect(createStagesSpy).toHaveBeenCalledWith(
        document,
        expect.arrayContaining([
          expect.objectContaining({
            id: routeStageTemplate.id,
            order: routeStageTemplate.order,
            participantsIds: participantsList,
          }),
        ]),
        em as unknown as EntityManager,
      );

      expect(em.create).toHaveBeenCalledWith(RouteEntity, {
        templateId: routeTemplateId,
        documentId: document.id,
        applicationId: undefined,
        stages: createdStages,
      });

      expect(result).toEqual(createdRoute);
    });

    it('Должен создать маршрут для заявления через createApplicationStages', async () => {
      const routeTemplateId = 'tpl-id';
      const stageTemplateId = 'stage-tpl-1';
      const userId = 'user-id';

      const application = makeEntity(ApplicationEntity, { id: 'app-id' });

      const clientStages: CreateRouteStageFromTemplateDto[] = [
        {
          templateId: stageTemplateId,
          participants: ['dep1'],
          participantSelect: 0,
        } as any,
      ];

      const dto: any = {
        routeTemplateId,
        stages: clientStages,
        em: em as unknown as EntityManager,
        application,
      };

      const routeStageTemplate = makeEntity(StageTemplateEntity, {
        id: stageTemplateId,
        order: 1,
        completeCondition: null,
        responsibleEnabled: false,
        canDeleteBeforeStageCompleted: false,
        type: StageType.EMPLOYER,
        actionType: StageActionType.PROCESSING,
        signingType: null,
        placeholder: null,
        multipleSigners: false,
      });

      const routeTemplate = makeEntity(RouteTemplateEntity, {
        id: routeTemplateId,
        stages: [routeStageTemplate],
      });

      em.findOne.mockResolvedValue(routeTemplate);

      const participantsList = ['user-1', 'user-2'];

      const getStageParticipantsListSpy = jest
        .spyOn(routesService, 'getStageParticipantsList')
        .mockResolvedValue(participantsList as any);

      const createdStages = [makeEntity(StageEntity, { id: 'stage-1' })];

      const createApplicationStagesSpy = jest
        .spyOn(routesService, 'createApplicationStages')
        .mockResolvedValue(createdStages as any);

      const createdRoute = makeEntity(RouteEntity, {
        templateId: routeTemplateId,
        documentId: undefined,
        applicationId: application.id,
        stages: createdStages,
      });

      (em.create as jest.Mock).mockReturnValue(createdRoute);

      const result = await routesService.createRouteFromTemplate(dto, userId);

      expect(em.findOne).toHaveBeenCalledWith(RouteTemplateEntity, {
        where: { id: routeTemplateId },
        relations: { stages: true },
      });

      expect(getStageParticipantsListSpy).toHaveBeenCalledWith(
        clientStages[0],
        em as unknown as EntityManager,
      );

      expect(createApplicationStagesSpy).toHaveBeenCalledWith(
        application,
        expect.arrayContaining([
          expect.objectContaining({
            id: routeStageTemplate.id,
            participantsIds: participantsList,
          }),
        ]),
        userId,
        em as unknown as EntityManager,
      );

      expect(em.create).toHaveBeenCalledWith(RouteEntity, {
        templateId: routeTemplateId,
        documentId: undefined,
        applicationId: application.id,
        stages: createdStages,
      });

      expect(result).toEqual(createdRoute);
    });

    it('Должен бросить ошибку, если шаблон маршрута не найден', async () => {
      const dto: any = {
        routeTemplateId: 'tpl-id',
        stages: [],
        em: em as unknown as EntityManager,
        document: makeEntity(DocumentEntity, { id: 'doc-id' }),
      };

      em.findOne.mockResolvedValue(null);

      await expect(routesService.createRouteFromTemplate(dto)).rejects.toThrow(
        new BadRequestException(RouteErrors.TEMPLATE_NOT_FOUND),
      );

      expect(em.create).not.toHaveBeenCalled();
    });

    it('5.1.3: Наследование сроков из шаблона — должен скопировать поля дедлайна', async () => {
      const routeTemplateId = 'tpl-id';
      const stageTemplateId = 'stage-tpl-1';

      const document = makeEntity(DocumentEntity, { id: 'doc-id' });

      const clientStages: CreateRouteStageFromTemplateDto[] = [
        {
          templateId: stageTemplateId,
          participants: [],
          participantSelect: 0,
        } as any,
      ];

      const dto: any = {
        routeTemplateId,
        stages: clientStages,
        em: em as unknown as EntityManager,
        document,
      };

      const routeStageTemplate = makeEntity(StageTemplateEntity, {
        id: stageTemplateId,
        order: 1,
        completeCondition: null,
        responsibleEnabled: false,
        canDeleteBeforeStageCompleted: false,
        type: StageType.EMPLOYER,
        actionType: StageActionType.SIGNING,
        signingType: null,
        placeholder: null,
        multipleSigners: false,
        deadlineType: StageDeadlineType.WORKING_DAYS,
        deadlineDays: 5,
        deadlineDate: null,
      });

      const routeTemplate = makeEntity(RouteTemplateEntity, {
        id: routeTemplateId,
        stages: [routeStageTemplate],
      });

      em.findOne.mockResolvedValue(routeTemplate);

      jest.spyOn(routesService, 'getStageParticipantsList').mockResolvedValue([] as any);

      const createStagesSpy = jest
        .spyOn(routesService, 'createStages')
        .mockResolvedValue([] as any);

      (em.create as jest.Mock).mockReturnValue(makeEntity(RouteEntity, {}));

      await routesService.createRouteFromTemplate(dto);

      expect(createStagesSpy).toHaveBeenCalledWith(
        document,
        expect.arrayContaining([
          expect.objectContaining({
            deadlineType: StageDeadlineType.WORKING_DAYS,
            deadlineDays: 5,
            deadlineDate: null,
          }),
        ]),
        em as unknown as EntityManager,
      );
    });

    it('Должен бросить ошибку, если список этапов некорректный (нет clientStage для stageTemplate)', async () => {
      const routeTemplateId = 'tpl-id';

      const routeStageTemplate1 = makeEntity(StageTemplateEntity, {
        id: 'stage-tpl-1',
      });
      const routeStageTemplate2 = makeEntity(StageTemplateEntity, {
        id: 'stage-tpl-2',
      });

      const routeTemplate = makeEntity(RouteTemplateEntity, {
        id: routeTemplateId,
        stages: [routeStageTemplate1, routeStageTemplate2],
      });

      em.findOne.mockResolvedValue(routeTemplate);

      const dto: any = {
        routeTemplateId,
        stages: [
          {
            templateId: 'stage-tpl-1',
            participants: [],
          } as any,
          // для stage-tpl-2 clientStage не передан → ошибка
        ],
        em: em as unknown as EntityManager,
        document: makeEntity(DocumentEntity, { id: 'doc-id' }),
      };

      const getStageParticipantsListSpy = jest.spyOn(routesService, 'getStageParticipantsList');

      await expect(routesService.createRouteFromTemplate(dto)).rejects.toThrow(
        new BadRequestException(RouteErrors.INCORRECT_STAGES_LIST),
      );

      // для второго этапа getStageParticipantsList не должен быть вызван
      expect(getStageParticipantsListSpy).toHaveBeenCalledTimes(1);
      expect(em.create).not.toHaveBeenCalled();
    });
  });

  describe('[updateRouteStage]: обновление этапа маршрута', () => {
    let tx: MockedEntityManager;

    beforeEach(() => {
      tx = repo.manager.getTransactionManager();
    });

    it('Должен кинуть ошибку, если этап не найден', async () => {
      tx.findOne.mockResolvedValue(null);

      await expect(
        routesService.updateRouteStage('route-id', 'stage-id', {} as any),
      ).rejects.toThrow(new BadRequestException(RouteErrors.STAGE_NOT_FOUND));

      expect(tx.findOne).toHaveBeenCalledWith(StageEntity, {
        where: { id: 'stage-id', routeId: 'route-id' },
        relations: {
          route: {
            document: true,
            application: true,
          },
          participants: true,
        },
      });
    });

    it('Должен кинуть ошибку, если у этапа нет маршрута', async () => {
      const stage = makeEntity(StageEntity, {
        id: 'stage-id',
        routeId: 'route-id',
        route: null as any,
      });

      tx.findOne.mockResolvedValue(stage);

      await expect(
        routesService.updateRouteStage('route-id', 'stage-id', {} as any),
      ).rejects.toThrow(new BadRequestException(RouteErrors.ROUTE_NOT_FOUND));
    });

    it('Должен обновить этап без изменения порядка, пересоздать участников и вернуть маршрут', async () => {
      const route = makeEntity(RouteEntity, { id: 'route-id' });

      const stage = makeEntity(StageEntity, {
        id: 'stage-id',
        routeId: 'route-id',
        route,
        order: 1,
        participants: [makeEntity(ParticipantEntity, { id: 'p1' })],
      });

      tx.findOne.mockResolvedValue(stage);

      const checkRouteStageSpy = jest
        .spyOn(routesService, 'checkRouteStage')
        .mockImplementation(() => undefined as any);

      const dto: any = {
        name: 'Updated stage',
        participantsIds: ['u1', 'u2'],
      };

      const mergedStage = makeEntity(StageEntity, {
        ...stage,
      });

      tx.merge.mockReturnValue(mergedStage as any);
      tx.save.mockResolvedValueOnce(mergedStage); // сохранение обновлённого этапа

      const newParticipants = [
        makeEntity(ParticipantEntity, { id: 'np1', userId: 'u1', stageId: 'stage-id' }),
        makeEntity(ParticipantEntity, { id: 'np2', userId: 'u2', stageId: 'stage-id' }),
      ];

      const generateStageParticipantsSpy = jest
        .spyOn(routesService, 'generateStageParticipants')
        .mockResolvedValue(newParticipants as any);

      const routeAfterUpdate = makeEntity(RouteEntity, { id: 'route-id' });

      const findRouteByIdSpy = jest
        .spyOn(routesService, 'findRouteById')
        .mockResolvedValue(routeAfterUpdate as any);

      await routesService.updateRouteStage('route-id', 'stage-id', dto);

      expect(checkRouteStageSpy).toHaveBeenCalledWith(route, stage);

      expect(tx.merge).toHaveBeenCalledWith(StageEntity, stage, dto);
      expect(tx.save).toHaveBeenCalledWith(mergedStage);

      expect(generateStageParticipantsSpy).toHaveBeenCalledWith(
        mergedStage,
        dto.participantsIds,
        tx,
      );

      expect(tx.delete).toHaveBeenCalledWith(ParticipantEntity, { stageId: stage.id });
      expect(tx.save).toHaveBeenCalledWith(newParticipants);

      expect(findRouteByIdSpy).toHaveBeenCalledWith('route-id', tx);
    });

    it('Должен кинуть ошибку, если новый order больше количества этапов', async () => {
      const route = makeEntity(RouteEntity, { id: 'route-id' });

      const stage = makeEntity(StageEntity, {
        id: 'stage-id',
        routeId: 'route-id',
        route,
        order: 1,
      });

      tx.findOne.mockResolvedValue(stage);
      jest.spyOn(routesService, 'checkRouteStage').mockImplementation(() => undefined as any);

      tx.countBy.mockResolvedValue(2); // всего 2 этапа

      const dto: any = {
        order: 3, // > stagesNumber
      };

      await expect(routesService.updateRouteStage('route-id', 'stage-id', dto)).rejects.toThrow(
        new BadRequestException(RouteErrors.STAGE_ORDER_INCORRECT),
      );
    });

    it('Должен сдвинуть последующие этапы вверх (order > stage.order)', async () => {
      const route = makeEntity(RouteEntity, { id: 'route-id' });

      const stage = makeEntity(StageEntity, {
        id: 'stage-1',
        routeId: 'route-id',
        route,
        order: 1,
        startedAt: new Date(),
      });

      tx.findOne.mockResolvedValue(stage);
      jest.spyOn(routesService, 'checkRouteStage').mockImplementation(() => undefined as any);

      tx.countBy.mockResolvedValue(3);

      const dto: any = {
        order: 3,
        participantsIds: [],
      };

      const nextStage2 = makeEntity(StageEntity, {
        id: 'stage-2',
        order: 2,
        startedAt: null,
      });
      const nextStage3 = makeEntity(StageEntity, {
        id: 'stage-3',
        order: 3,
        startedAt: null,
      });

      tx.find.mockResolvedValue([nextStage2, nextStage3]);

      tx.merge.mockImplementation((_Entity, s, _dto) => s);
      tx.save.mockResolvedValue(null as any);

      jest.spyOn(routesService, 'generateStageParticipants').mockResolvedValue([] as any);
      jest
        .spyOn(routesService, 'findRouteById')
        .mockResolvedValue(makeEntity(RouteEntity, { id: 'route-id' }) as any);

      await routesService.updateRouteStage('route-id', 'stage-1', dto);

      // старый этап теряет startedAt, первый nextStage получает startedAt
      expect(stage.startedAt).toBeNull();
      expect(nextStage2.startedAt).toBeInstanceOf(Date);

      // порядки уменьшились
      expect(nextStage2.order).toBe(1);
      expect(nextStage3.order).toBe(2);

      expect(tx.save).toHaveBeenCalledWith([nextStage2, nextStage3]);
    });

    it('Должен сдвинуть предыдущие этапы вниз (order < stage.order) и кинуть ошибку, если следующий завершен', async () => {
      const route = makeEntity(RouteEntity, { id: 'route-id' });

      const stage = makeEntity(StageEntity, {
        id: 'stage-3',
        routeId: 'route-id',
        route,
        order: 3,
      });

      tx.findOne.mockResolvedValue(stage);
      jest.spyOn(routesService, 'checkRouteStage').mockImplementation(() => undefined as any);

      tx.countBy.mockResolvedValue(3);

      const dto: any = {
        order: 1,
        participantsIds: [],
      };

      const prevStage1 = makeEntity(StageEntity, {
        id: 'stage-1',
        order: 1,
        startedAt: null,
        completedAt: new Date(), // завершён ⇒ ошибка
      });

      tx.find.mockResolvedValue([prevStage1]);

      await expect(routesService.updateRouteStage('route-id', 'stage-3', dto)).rejects.toThrow(
        new BadRequestException(RouteErrors.UPDATE_COMPLETED_STAGE),
      );
    });

    it('Должен вернуть ошибку - Нельзя редактировать завершенный этап', async () => {
      const route = makeEntity(RouteEntity, { id: 'route-id' });

      const stage = makeEntity(StageEntity, {
        id: 'stage-3',
        routeId: 'route-id',
        route,
        order: 3,
        completedAt: new Date(),
      });

      tx.findOne.mockResolvedValue(stage);
      tx.countBy.mockResolvedValue(3);

      const dto: any = {
        order: 1,
      };

      await expect(routesService.updateRouteStage('route-id', 'stage-3', dto)).rejects.toThrow(
        new BadRequestException(RouteErrors.UPDATE_COMPLETED_STAGE),
      );
    });

    it('Должен вернуть ошибку - Нельзя редактировать завершенный этап', async () => {
      const route = makeEntity(RouteEntity, { id: 'route-id' });

      const stage = makeEntity(StageEntity, {
        id: 'stage-3',
        routeId: 'route-id',
        route,
        order: 3,
        rejectedAt: new Date(),
      });

      tx.findOne.mockResolvedValue(stage);
      tx.countBy.mockResolvedValue(3);

      const dto: any = {
        order: 1,
      };

      await expect(routesService.updateRouteStage('route-id', 'stage-3', dto)).rejects.toThrow(
        new BadRequestException(RouteErrors.UPDATE_COMPLETED_STAGE),
      );
    });

    it('5.1.6: Изменение срока на активном этапе — должен пересчитать deadlineAt и сбросить флаги', async () => {
      const route = makeEntity(RouteEntity, { id: 'route-id' });
      const startedAt = new Date('2026-03-10T00:00:00Z');

      const stage = makeEntity(StageEntity, {
        id: 'stage-id',
        routeId: 'route-id',
        route,
        order: 1,
        startedAt,
        deadlineNotifiedAt: new Date('2026-03-15'),
        overdueNotifiedAt: new Date('2026-03-16'),
        participants: [],
      });

      tx.findOne.mockResolvedValue(stage);
      jest.spyOn(routesService, 'checkRouteStage').mockImplementation(() => undefined as any);

      const dto: any = {
        deadlineType: StageDeadlineType.WORKING_DAYS,
        deadlineDays: 10,
        participantsIds: [],
      };

      const expectedDeadline = new Date('2026-03-24');
      productionCalendarService.getPeriodEnd.mockResolvedValue([{ date: '2026-03-24' }] as any);

      const mergedStage = makeEntity(StageEntity, {
        ...stage,
        deadlineType: StageDeadlineType.WORKING_DAYS,
        deadlineDays: 10,
        startedAt,
      });

      tx.merge.mockReturnValue(mergedStage as any);
      tx.save.mockResolvedValue(mergedStage as any);

      jest.spyOn(routesService, 'generateStageParticipants').mockResolvedValue([] as any);
      jest
        .spyOn(routesService, 'findRouteById')
        .mockResolvedValue(makeEntity(RouteEntity, { id: 'route-id' }) as any);

      await routesService.updateRouteStage('route-id', 'stage-id', dto);

      expect(productionCalendarService.getPeriodEnd).toHaveBeenCalled();
      expect(mergedStage.deadlineAt).toEqual(expectedDeadline);
      expect(mergedStage.deadlineNotifiedAt).toBeNull();
      expect(mergedStage.overdueNotifiedAt).toBeNull();
    });
  });

  describe('[addRouteStage]: добавление этапа маршрута', () => {
    let tx: jest.Mocked<EntityManager>;

    beforeEach(() => {
      tx = repo.manager.getTransactionManager() as unknown as jest.Mocked<EntityManager>;
    });

    it('Должен кинуть ошибку, если order больше количества этапов + 1', async () => {
      tx.countBy.mockResolvedValue(2); // уже 2 этапа

      const dto: any = {
        order: 4, // > 2 + 1
        participantsIds: [],
      };

      await expect(routesService.addRouteStage('route-id', dto)).rejects.toThrow(
        new BadRequestException(RouteErrors.INCORRECT_STAGES_LIST),
      );
    });

    it('Должен кинуть ошибку, если маршрут не найден', async () => {
      tx.countBy.mockResolvedValue(1);
      tx.findOne.mockResolvedValue(null);

      const dto: any = {
        order: 1,
        participantsIds: [],
      };

      await expect(routesService.addRouteStage('route-id', dto)).rejects.toThrow(
        new BadRequestException(RouteErrors.ROUTE_NOT_FOUND),
      );
    });

    it('Должен кинуть ошибку, если маршрут уже завершен', async () => {
      tx.countBy.mockResolvedValue(1);

      const route = makeEntity(RouteEntity, {
        id: 'route-id',
        document: makeEntity(DocumentEntity, { flowCompletedAt: new Date() }),
        application: null as any,
      });

      tx.findOne.mockResolvedValue(route);

      const dto: any = {
        order: 1,
        participantsIds: [],
      };

      await expect(routesService.addRouteStage('route-id', dto)).rejects.toThrow(
        new BadRequestException(RouteErrors.ROUTE_COMPLETED),
      );
    });

    it('Должен добавить этап в середину и сдвинуть последующие', async () => {
      tx.countBy.mockResolvedValue(3);

      const route = makeEntity(RouteEntity, {
        id: 'route-id',
        document: makeEntity(DocumentEntity, { flowCompletedAt: null }),
        application: null as any,
      });

      // первый findOne(RouteEntity)
      tx.findOne.mockResolvedValueOnce(route);

      const dto: any = {
        order: 2,
        type: StageType.CREATOR,
        participantsIds: ['u1'],
      };

      const newStage = makeEntity(StageEntity, { id: 'new-stage' });
      tx.create.mockReturnValue(newStage as any);

      const nextStage2 = makeEntity(StageEntity, {
        id: 'stage-2',
        order: 2,
        startedAt: new Date(),
      });
      const nextStage3 = makeEntity(StageEntity, {
        id: 'stage-3',
        order: 3,
        startedAt: null,
      });

      tx.find.mockResolvedValue([nextStage2, nextStage3]);

      const checkRouteStageSpy = jest
        .spyOn(routesService, 'checkRouteStage')
        .mockImplementation(() => undefined as any);

      const generatedParticipants = [
        makeEntity(ParticipantEntity, { id: 'p1', userId: 'u1', stageId: 'new-stage' }),
      ];

      const generateStageParticipantsSpy = jest
        .spyOn(routesService, 'generateStageParticipants')
        .mockResolvedValue(generatedParticipants as any);

      const routeAfterAdd = makeEntity(RouteEntity, { id: 'route-id' });

      const findRouteByIdSpy = jest
        .spyOn(routesService, 'findRouteById')
        .mockResolvedValue(routeAfterAdd as any);

      await routesService.addRouteStage('route-id', dto);

      expect(checkRouteStageSpy).toHaveBeenCalledWith(route, nextStage2);

      // первый nextStage теряет startedAt, новый этап его получает
      expect(nextStage2.startedAt).toBeNull();
      expect(newStage.startedAt).toBeInstanceOf(Date);

      // порядки сдвинулись
      expect(nextStage2.order).toBe(3);
      expect(nextStage3.order).toBe(4);

      expect(tx.save).toHaveBeenCalledWith([nextStage2, nextStage3]);

      expect(generateStageParticipantsSpy).toHaveBeenCalledWith(newStage, dto.participantsIds, tx);
      expect(newStage.participants).toBe(generatedParticipants);
      expect(tx.save).toHaveBeenCalledWith(newStage);

      expect(findRouteByIdSpy).toHaveBeenCalledWith('route-id', tx);
    });

    it('Должен добавить этап в конец маршрута и выставить startedAt, если предыдущий завершен', async () => {
      tx.countBy.mockResolvedValue(2); // 2 этапа, новый будет 3

      const route = makeEntity(RouteEntity, {
        id: 'route-id',
        document: makeEntity(DocumentEntity, { flowCompletedAt: null }),
        application: null as any,
      });

      // первый findOne(RouteEntity)
      tx.findOne.mockResolvedValueOnce(route);

      const dto: any = {
        order: 3,
        type: StageType.CREATOR,
        participantsIds: [],
      };

      const newStage = makeEntity(StageEntity, { id: 'new-stage' });
      tx.create.mockReturnValue(newStage as any);

      const checkRouteStageSpy = jest
        .spyOn(routesService, 'checkRouteStage')
        .mockImplementation(() => undefined as any);

      // второй findOne – prevStage
      const prevStage = makeEntity(StageEntity, {
        id: 'stage-2',
        order: 2,
        completedAt: new Date(),
      });
      tx.findOne.mockResolvedValueOnce(prevStage);

      jest.spyOn(routesService, 'generateStageParticipants').mockResolvedValue([] as any);

      const routeAfterAdd = makeEntity(RouteEntity, { id: 'route-id' });
      jest.spyOn(routesService, 'findRouteById').mockResolvedValue(routeAfterAdd as any);

      await routesService.addRouteStage('route-id', dto);

      expect(checkRouteStageSpy).toHaveBeenCalledWith(route);

      // т.к. prevStage.completedAt есть, newStage.startedAt должен быть выставлен
      expect(newStage.startedAt).toBeInstanceOf(Date);

      expect(tx.save).toHaveBeenCalledWith(newStage);
    });
  });
});

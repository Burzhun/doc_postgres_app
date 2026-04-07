import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';

import { FileEntity } from '../../files/entities/file.entity';
import { FilesService } from '../../files/files.service';
import { PdfService } from '../../pdf/pdf.service';
import { makeEntity } from '../../shared/tests/make-entity';
import { MockedRepository, mockRepository } from '../../shared/tests/mock-repository';
import { TemplaterService } from '../../templater/templater.service';
import { ApplicationTypeEntity } from '../applications-types/entities/application-type.entity';
import { CommentsService } from '../comments/comments.service';
import { NqesService } from '../nqes/nqes.service';
import { RelationsService } from '../relations/relations.service';
import { ParticipantStageSigningType } from '../routes/entities/participant.entity';
import { RoutesService } from '../routes/routes.service';
import { StageActionType } from '../routes-templates/entities/stage-template.entity';
import { QesService } from '../signatures/qes.service';
import { SesService } from '../signatures/ses.service';
import { UserEntity } from '../users/entities/user.entity';

import { ApplicationEntity } from './entities/application.entity';
import { ApplicationsService } from './applications.service';

describe('[ApplicationsService]: сервис заявлений', () => {
  let service: ApplicationsService;
  let repo: MockedRepository<ApplicationEntity>;
  let typesRepo: MockedRepository<ApplicationTypeEntity>;
  let filesRepo: MockedRepository<FileEntity>;
  let commentsService: { addApplicationComment: jest.Mock };
  let relationsService: { loadRelatedEntities: jest.Mock };
  let routesService: {
    handleCurrentStage: jest.Mock;
    sendStageNotifications: jest.Mock;
    handleSetResponsible: jest.Mock;
    createRouteFromTemplate: jest.Mock;
  };
  let sesService: { signApplication: jest.Mock; getSignatures: jest.Mock };
  let qesService: {
    signApplication: jest.Mock;
    getSignatures: jest.Mock;
    findByApplicationId: jest.Mock;
  };
  let nqesService: {
    getSignatures: jest.Mock;
    findByApplicationId: jest.Mock;
    activateToken: jest.Mock;
  };
  let pdfService: { updateSignaturesPage: jest.Mock; generatePdf: jest.Mock };

  const spaceId = 'space-id';
  const applicationId = 'application-id';
  const userId = 'user-id';
  const personId = 'person-id';

  beforeEach(async () => {
    repo = mockRepository<ApplicationEntity>();
    typesRepo = mockRepository<ApplicationTypeEntity>();
    filesRepo = mockRepository<FileEntity>();

    commentsService = { addApplicationComment: jest.fn() };
    relationsService = { loadRelatedEntities: jest.fn().mockResolvedValue([]) };
    routesService = {
      handleCurrentStage: jest.fn(),
      sendStageNotifications: jest.fn(),
      handleSetResponsible: jest.fn(),
      createRouteFromTemplate: jest.fn(),
    };
    sesService = {
      signApplication: jest.fn(),
      getSignatures: jest.fn().mockResolvedValue([]),
    };
    qesService = {
      signApplication: jest.fn(),
      getSignatures: jest.fn().mockResolvedValue([]),
      findByApplicationId: jest.fn().mockResolvedValue([]),
    };
    nqesService = {
      getSignatures: jest.fn().mockResolvedValue([]),
      findByApplicationId: jest.fn().mockResolvedValue([]),
      activateToken: jest.fn(),
    };
    pdfService = {
      updateSignaturesPage: jest.fn(),
      generatePdf: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ApplicationsService,
        {
          provide: getRepositoryToken(ApplicationEntity),
          useValue: repo,
        },
        {
          provide: getRepositoryToken(ApplicationTypeEntity),
          useValue: typesRepo,
        },
        {
          provide: getRepositoryToken(FileEntity),
          useValue: filesRepo,
        },
        {
          provide: CommentsService,
          useValue: commentsService,
        },
        {
          provide: RoutesService,
          useValue: routesService,
        },
        {
          provide: SesService,
          useValue: sesService,
        },
        {
          provide: QesService,
          useValue: qesService,
        },
        {
          provide: PdfService,
          useValue: pdfService,
        },
        {
          provide: FilesService,
          useValue: { getFileById: jest.fn(), uploadFileAsBuffer: jest.fn() },
        },
        {
          provide: TemplaterService,
          useValue: { fill: jest.fn() },
        },
        {
          provide: RelationsService,
          useValue: relationsService,
        },
        {
          provide: NqesService,
          useValue: nqesService,
        },
      ],
    }).compile();

    service = module.get<ApplicationsService>(ApplicationsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('[findById]: поиск заявления по id', () => {
    it('должен вернуть заявление со связанными сущностями', async () => {
      const application = makeEntity(ApplicationEntity, { id: applicationId, spaceId });
      const related = [{ id: randomUUID() }];
      repo.findOne.mockResolvedValue(application);
      relationsService.loadRelatedEntities.mockResolvedValue(related);

      const result = await service.findById(spaceId, applicationId);

      expect(result).toEqual({ ...application, related });
      expect(relationsService.loadRelatedEntities).toHaveBeenCalledWith(
        applicationId,
        repo.manager,
      );
    });

    it('должен бросить NotFoundException если заявление не найдено', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(service.findById(spaceId, applicationId)).rejects.toThrow(NotFoundException);
    });
  });

  describe('[update]: обновление заявления', () => {
    it('должен бросить NotFoundException если заявление не найдено', async () => {
      repo.findOneBy.mockResolvedValue(null);

      await expect(service.update(spaceId, applicationId, {})).rejects.toThrow(NotFoundException);
    });

    it('должен бросить BadRequestException если тип заявления не найден', async () => {
      const application = makeEntity(ApplicationEntity, { id: applicationId, spaceId });
      repo.findOneBy.mockResolvedValue(application);
      typesRepo.existsBy.mockResolvedValue(false);

      await expect(
        service.update(spaceId, applicationId, { applicationTypeId: randomUUID() }),
      ).rejects.toThrow(BadRequestException);
    });

    it('должен обновить заявление и вернуть его', async () => {
      const application = makeEntity(ApplicationEntity, {
        id: applicationId,
        spaceId,
        notice: 'старое',
      });
      const fileId = randomUUID();
      const updated = makeEntity(ApplicationEntity, { ...application, notice: 'новое' });
      repo.findOneBy.mockResolvedValue(application);
      repo.merge.mockReturnValue(updated);
      repo.save.mockResolvedValue(updated);
      repo.findOne.mockResolvedValue(updated);

      const result = await service.update(spaceId, applicationId, { fileId });

      expect(repo.save).toHaveBeenCalledTimes(1);
      expect(result).toEqual({ ...updated, related: [] });
    });
  });

  describe('[updateNotice]: обновление примечания', () => {
    it('должен бросить NotFoundException если заявление не найдено', async () => {
      repo.findOneBy.mockResolvedValue(null);

      await expect(service.updateNotice(spaceId, applicationId, 'новое')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('должен обновить примечание и вернуть заявление', async () => {
      const application = makeEntity(ApplicationEntity, {
        id: applicationId,
        spaceId,
        notice: null,
      });
      const updated = makeEntity(ApplicationEntity, { ...application, notice: 'новое' });
      repo.findOneBy.mockResolvedValue(application);
      repo.merge.mockReturnValue(updated);
      repo.save.mockResolvedValue(updated);
      repo.findOne.mockResolvedValue(updated);

      await service.updateNotice(spaceId, applicationId, 'новое');

      expect(repo.save).toHaveBeenCalledTimes(1);
    });
  });

  describe('[deleteMany]: мягкое удаление заявлений', () => {
    it('должен вернуть количество удалённых заявлений', async () => {
      const ids = [applicationId, randomUUID()];
      repo.softDelete.mockResolvedValue({ affected: 2 });

      const result = await service.deleteMany(ids);

      expect(repo.softDelete).toHaveBeenCalledWith(ids);
      expect(result).toBe(2);
    });
  });

  describe('[addComment]: добавление комментария', () => {
    it('должен бросить BadRequestException если заявление не найдено', async () => {
      repo.findOneBy.mockResolvedValue(null);

      await expect(
        service.addComment({ spaceId, id: applicationId, personId, text: 'текст' }),
      ).rejects.toThrow(BadRequestException);

      expect(commentsService.addApplicationComment).not.toHaveBeenCalled();
    });

    it('должен добавить комментарий и вернуть заявление', async () => {
      const application = makeEntity(ApplicationEntity, { id: applicationId, spaceId });
      repo.findOneBy.mockResolvedValue(application);
      repo.findOne.mockResolvedValue(application);

      await service.addComment({ spaceId, id: applicationId, personId, text: 'текст' });

      expect(commentsService.addApplicationComment).toHaveBeenCalledWith(
        applicationId,
        personId,
        'текст',
      );
    });
  });

  describe('[reject]: отклонение заявления', () => {
    it('должен бросить NotFoundException если заявление не найдено', async () => {
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(null);

      await expect(service.reject(spaceId, applicationId, userId, 'причина')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('должен бросить BadRequestException если заявление уже отклонено', async () => {
      const tx = repo.manager.getTransactionManager();
      const application = makeEntity(ApplicationEntity, {
        id: applicationId,
        spaceId,
        rejectedAt: new Date(),
      });
      tx.findOne.mockResolvedValue(application);

      await expect(service.reject(spaceId, applicationId, userId, 'причина')).rejects.toThrow(
        'application already rejected',
      );
    });

    it('должен отклонить заявление и вызвать handleCurrentStage', async () => {
      const tx = repo.manager.getTransactionManager();
      const application = makeEntity(ApplicationEntity, {
        id: applicationId,
        spaceId,
        rejectedAt: null,
      });

      tx.findOne.mockResolvedValueOnce(application).mockResolvedValue(application);
      routesService.handleCurrentStage.mockResolvedValue(undefined);

      await service.reject(spaceId, applicationId, userId, 'причина');

      expect(routesService.handleCurrentStage).toHaveBeenCalledWith(
        expect.objectContaining({ id: applicationId }),
        userId,
        'reject',
        tx,
      );
    });
  });

  describe('[setResponsible]: назначение ответственного', () => {
    it('должен бросить NotFoundException если заявление не найдено', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId });
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(null);

      await expect(service.setResponsible(spaceId, applicationId, user)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('должен бросить BadRequestException если пользователь не найден', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId });
      const tx = repo.manager.getTransactionManager();
      const application = makeEntity(ApplicationEntity, {
        id: applicationId,
        spaceId,
        responsibleId: null,
      });
      tx.findOne.mockResolvedValue(application);
      tx.existsBy.mockResolvedValue(false);

      await expect(service.setResponsible(spaceId, applicationId, user)).rejects.toThrow(
        'user not exists',
      );
    });

    it('должен бросить BadRequestException если ответственный уже назначен', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId });
      const tx = repo.manager.getTransactionManager();
      const application = makeEntity(ApplicationEntity, {
        id: applicationId,
        spaceId,
        responsibleId: randomUUID(),
      });
      tx.findOne.mockResolvedValue(application);
      tx.existsBy.mockResolvedValue(true);

      await expect(service.setResponsible(spaceId, applicationId, user)).rejects.toThrow(
        'responsible already exists',
      );
    });

    it('должен назначить ответственного и вызвать handleSetResponsible', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId });
      const tx = repo.manager.getTransactionManager();
      const application = makeEntity(ApplicationEntity, {
        id: applicationId,
        spaceId,
        responsibleId: null,
      });

      tx.findOne.mockResolvedValueOnce(application).mockResolvedValue(application);
      tx.existsBy.mockResolvedValue(true);
      routesService.handleSetResponsible.mockResolvedValue(undefined);

      await service.setResponsible(spaceId, applicationId, user);

      expect(routesService.handleSetResponsible).toHaveBeenCalledWith(
        expect.objectContaining({ id: applicationId, responsibleId: personId }),
        userId,
        tx,
      );
    });
  });

  describe('[signSes]: подписание заявления СЭП', () => {
    it('должен бросить NotFoundException если заявление не найдено', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId });
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(null);

      await expect(service.signSes(spaceId, applicationId, user)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('должен вызвать handleCurrentStage и signApplication', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId });
      const tx = repo.manager.getTransactionManager();
      const printFormFileId = randomUUID();
      const application = makeEntity(ApplicationEntity, {
        id: applicationId,
        spaceId,
        printFormFileId,
      });

      tx.findOne.mockResolvedValue(application);
      routesService.handleCurrentStage.mockResolvedValue(undefined);
      sesService.signApplication.mockResolvedValue(undefined);
      pdfService.updateSignaturesPage.mockResolvedValue(printFormFileId);

      await service.signSes(spaceId, applicationId, user);

      expect(routesService.handleCurrentStage).toHaveBeenCalledWith(
        expect.objectContaining({ id: applicationId }),
        userId,
        StageActionType.SIGNING,
        tx,
        ParticipantStageSigningType.SES,
      );
      expect(sesService.signApplication).toHaveBeenCalledWith(
        expect.objectContaining({ id: applicationId }),
        user,
        tx,
      );
    });

    it('должен обновить printFormFileId если он изменился', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId });
      const tx = repo.manager.getTransactionManager();
      const oldPrintFormFileId = randomUUID();
      const newPrintFormFileId = randomUUID();
      const application = makeEntity(ApplicationEntity, {
        id: applicationId,
        spaceId,
        printFormFileId: oldPrintFormFileId,
      });

      tx.findOne.mockResolvedValue(application);
      routesService.handleCurrentStage.mockResolvedValue(undefined);
      sesService.signApplication.mockResolvedValue(undefined);
      pdfService.updateSignaturesPage.mockResolvedValue(newPrintFormFileId);

      await service.signSes(spaceId, applicationId, user);

      expect(tx.update).toHaveBeenCalledWith(ApplicationEntity, application.id, {
        printFormFileId: newPrintFormFileId,
      });
    });

    it('не должен обновлять printFormFileId если он не изменился', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId });
      const tx = repo.manager.getTransactionManager();
      const printFormFileId = randomUUID();
      const application = makeEntity(ApplicationEntity, {
        id: applicationId,
        spaceId,
        printFormFileId,
      });

      tx.findOne.mockResolvedValue(application);
      routesService.handleCurrentStage.mockResolvedValue(undefined);
      sesService.signApplication.mockResolvedValue(undefined);
      pdfService.updateSignaturesPage.mockResolvedValue(printFormFileId);

      await service.signSes(spaceId, applicationId, user);

      expect(tx.update).not.toHaveBeenCalled();
    });
  });

  describe('[signQes]: подписание заявления КЭП', () => {
    it('должен бросить NotFoundException если заявление не найдено', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId });
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(null);

      await expect(service.signQes(spaceId, applicationId, user, {} as any)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('должен вызвать handleCurrentStage с типом QES', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId });
      const tx = repo.manager.getTransactionManager();
      const printFormFileId = randomUUID();
      const application = makeEntity(ApplicationEntity, {
        id: applicationId,
        spaceId,
        printFormFileId,
      });

      tx.findOne.mockResolvedValue(application);
      routesService.handleCurrentStage.mockResolvedValue(undefined);
      qesService.signApplication.mockResolvedValue(undefined);
      pdfService.updateSignaturesPage.mockResolvedValue(printFormFileId);

      await service.signQes(spaceId, applicationId, user, {} as any);

      expect(routesService.handleCurrentStage).toHaveBeenCalledWith(
        expect.objectContaining({ id: applicationId }),
        userId,
        StageActionType.SIGNING,
        tx,
        ParticipantStageSigningType.QES,
      );
      expect(qesService.signApplication).toHaveBeenCalledWith(
        expect.objectContaining({
          application: expect.objectContaining({ id: applicationId }),
          user,
        }),
        tx,
      );
    });

    it('должен обновить printFormFileId если он изменился', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId });
      const tx = repo.manager.getTransactionManager();
      const oldPrintFormFileId = randomUUID();
      const newPrintFormFileId = randomUUID();
      const application = makeEntity(ApplicationEntity, {
        id: applicationId,
        spaceId,
        printFormFileId: oldPrintFormFileId,
      });

      tx.findOne.mockResolvedValue(application);
      routesService.handleCurrentStage.mockResolvedValue(undefined);
      qesService.signApplication.mockResolvedValue(undefined);
      pdfService.updateSignaturesPage.mockResolvedValue(newPrintFormFileId);

      await service.signQes(spaceId, applicationId, user, {} as any);

      expect(tx.update).toHaveBeenCalledWith(ApplicationEntity, application.id, {
        printFormFileId: newPrintFormFileId,
      });
    });

    it('не должен обновлять printFormFileId если он не изменился', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId });
      const tx = repo.manager.getTransactionManager();
      const printFormFileId = randomUUID();
      const application = makeEntity(ApplicationEntity, {
        id: applicationId,
        spaceId,
        printFormFileId,
      });

      tx.findOne.mockResolvedValue(application);
      routesService.handleCurrentStage.mockResolvedValue(undefined);
      qesService.signApplication.mockResolvedValue(undefined);
      pdfService.updateSignaturesPage.mockResolvedValue(printFormFileId);

      await service.signQes(spaceId, applicationId, user, {} as any);

      expect(tx.update).not.toHaveBeenCalled();
    });
  });

  describe('[markAsSeen]: отметка о просмотре', () => {
    it('должен бросить NotFoundException если заявление не найдено', async () => {
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(null);

      await expect(service.markAsSeen(spaceId, applicationId, userId)).rejects.toThrow(
        `application with id ${applicationId} not found`,
      );
    });

    it('должен вызвать handleCurrentStage и вернуть заявление', async () => {
      const tx = repo.manager.getTransactionManager();
      const application = makeEntity(ApplicationEntity, { id: applicationId, spaceId });

      tx.findOne.mockResolvedValueOnce(application).mockResolvedValue(application);
      routesService.handleCurrentStage.mockResolvedValue(undefined);

      await service.markAsSeen(spaceId, applicationId, userId);

      expect(routesService.handleCurrentStage).toHaveBeenCalledWith(
        expect.objectContaining({ id: applicationId }),
        userId,
        StageActionType.RECEIVING,
        tx,
      );
    });
  });

  describe('[process]: обработка заявления', () => {
    it('должен бросить NotFoundException если заявление не найдено', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId });
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(null);

      await expect(service.process(spaceId, applicationId, user)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('должен вызвать handleCurrentStage и signApplication', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId });
      const tx = repo.manager.getTransactionManager();
      const application = makeEntity(ApplicationEntity, { id: applicationId, spaceId });

      tx.findOne.mockResolvedValue(application);
      routesService.handleCurrentStage.mockResolvedValue(undefined);
      sesService.signApplication.mockResolvedValue(undefined);

      await service.process(spaceId, applicationId, user);

      expect(routesService.handleCurrentStage).toHaveBeenCalledWith(
        expect.objectContaining({ id: applicationId }),
        userId,
        StageActionType.PROCESSING,
        tx,
      );
      expect(sesService.signApplication).toHaveBeenCalledWith(
        expect.objectContaining({ id: applicationId }),
        user,
        tx,
      );
    });
  });

  describe('[approve]: согласование заявления', () => {
    it('должен бросить NotFoundException если заявление не найдено', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId });
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(null);

      await expect(service.approve(spaceId, applicationId, user)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('должен вызвать handleCurrentStage и signApplication', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId });
      const tx = repo.manager.getTransactionManager();
      const printFormFileId = randomUUID();
      const application = makeEntity(ApplicationEntity, {
        id: applicationId,
        spaceId,
        printFormFileId,
      });

      tx.findOne.mockResolvedValue(application);
      routesService.handleCurrentStage.mockResolvedValue(undefined);
      sesService.signApplication.mockResolvedValue(undefined);
      pdfService.updateSignaturesPage.mockResolvedValue(printFormFileId);

      await service.approve(spaceId, applicationId, user);

      expect(routesService.handleCurrentStage).toHaveBeenCalledWith(
        expect.objectContaining({ id: applicationId }),
        userId,
        StageActionType.APPROVING,
        tx,
      );
      expect(sesService.signApplication).toHaveBeenCalledWith(
        expect.objectContaining({ id: applicationId }),
        user,
        tx,
      );
    });

    it('должен обновить printFormFileId если он изменился', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId });
      const tx = repo.manager.getTransactionManager();
      const oldPrintFormFileId = randomUUID();
      const newPrintFormFileId = randomUUID();
      const application = makeEntity(ApplicationEntity, {
        id: applicationId,
        spaceId,
        printFormFileId: oldPrintFormFileId,
      });

      tx.findOne.mockResolvedValue(application);
      routesService.handleCurrentStage.mockResolvedValue(undefined);
      sesService.signApplication.mockResolvedValue(undefined);
      pdfService.updateSignaturesPage.mockResolvedValue(newPrintFormFileId);

      await service.approve(spaceId, applicationId, user);

      expect(tx.update).toHaveBeenCalledWith(ApplicationEntity, application.id, {
        printFormFileId: newPrintFormFileId,
      });
    });
  });

  describe('[review]: ознакомление с заявлением', () => {
    it('должен бросить NotFoundException если заявление не найдено', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId });
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(null);

      await expect(service.review(spaceId, applicationId, user)).rejects.toThrow(NotFoundException);
    });

    it('должен вызвать handleCurrentStage и signApplication', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId });
      const tx = repo.manager.getTransactionManager();
      const application = makeEntity(ApplicationEntity, { id: applicationId, spaceId });

      tx.findOne.mockResolvedValue(application);
      routesService.handleCurrentStage.mockResolvedValue(undefined);
      sesService.signApplication.mockResolvedValue(undefined);

      await service.review(spaceId, applicationId, user);

      expect(routesService.handleCurrentStage).toHaveBeenCalledWith(
        expect.objectContaining({ id: applicationId }),
        userId,
        StageActionType.REVIEW,
        tx,
      );
      expect(sesService.signApplication).toHaveBeenCalledWith(
        expect.objectContaining({ id: applicationId }),
        user,
        tx,
      );
    });
  });

  describe('[create]: создание заявления', () => {
    const dto = {
      applicationTypeId: randomUUID(),
      employeeId: randomUUID(),
      date: '2024-01-01',
      templateFields: [],
      stages: [],
      notice: 'notice1',
      attachmentsIds: [],
    };

    it('должен бросить BadRequestException если тип заявления не найден', async () => {
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(null);

      await expect(service.create(spaceId, dto)).rejects.toThrow('Не найден тип заявления');
    });

    it('должен бросить BadRequestException если сотрудник не найден', async () => {
      const tx = repo.manager.getTransactionManager();
      const appType = {
        id: dto.applicationTypeId,
        allowRetroactively: true,
        templateFields: [],
        organizationsTemplates: [],
      };
      tx.findOne.mockResolvedValueOnce(appType).mockResolvedValueOnce(null);

      await expect(service.create(spaceId, dto)).rejects.toThrow('Не найден сотрудник');
    });

    it('должен бросить BadRequestException если в организации не задан руководитель', async () => {
      const tx = repo.manager.getTransactionManager();
      const appType = {
        id: dto.applicationTypeId,
        allowRetroactively: true,
        templateFields: [],
        organizationsTemplates: [],
      };
      const employee = {
        id: dto.employeeId,
        organizationId: randomUUID(),
        organization: { topManagerId: null },
      };
      tx.findOne.mockResolvedValueOnce(appType).mockResolvedValueOnce(employee);

      await expect(service.create(spaceId, dto)).rejects.toThrow(
        'Не найдено лицо, действующее без доверенности в организации',
      );
    });
  });

  describe('[generateApproversPdf]: генерация листа согласования', () => {
    it('должен вернуть pdf и имя файла', async () => {
      const application = makeEntity(ApplicationEntity, {
        id: applicationId,
        spaceId,
        date: '2024-01-01',
        applicationType: { name: 'Тестовый тип' } as any,
      });
      const pdfBuffer = Buffer.from('pdf');
      repo.findOne.mockResolvedValue(application);
      pdfService.generatePdf.mockResolvedValue(pdfBuffer);

      const result = await service.generateApproversPdf(spaceId, applicationId);

      expect(pdfService.generatePdf).toHaveBeenCalledWith(
        'approvers_list.hbs',
        expect.objectContaining({ type: 'заявления', name: 'Тестовый тип' }),
      );
      expect(result.body).toBe(pdfBuffer);
      expect(result.filename).toContain('Лист_согласования');
    });
  });

  describe('[generateReviewersPdf]: генерация листа ознакомления', () => {
    it('должен вернуть pdf и имя файла', async () => {
      const application = makeEntity(ApplicationEntity, {
        id: applicationId,
        spaceId,
        date: '2024-01-01',
        applicationType: { name: 'Тестовый тип' } as any,
      });
      const pdfBuffer = Buffer.from('pdf');
      repo.findOne.mockResolvedValue(application);
      pdfService.generatePdf.mockResolvedValue(pdfBuffer);

      const result = await service.generateReviewersPdf(spaceId, applicationId);

      expect(pdfService.generatePdf).toHaveBeenCalledWith(
        'reviewers_list.hbs',
        expect.objectContaining({ type: 'заявления', name: 'Тестовый тип' }),
      );
      expect(result.body).toBe(pdfBuffer);
      expect(result.filename).toContain('Лист_ознакомления');
    });
  });

  describe('[getSignatures]: получение подписей заявления', () => {
    it('должен вернуть объединённый отсортированный список подписей', async () => {
      const application = makeEntity(ApplicationEntity, { id: applicationId, spaceId });
      const earlier = new Date('2024-01-01T10:00:00Z');
      const later = new Date('2024-01-01T11:00:00Z');
      const sesSig = { signedAt: earlier } as any;
      const qesSig = { signedAt: later } as any;

      sesService.getSignatures.mockResolvedValue([sesSig]);
      qesService.getSignatures.mockResolvedValue([qesSig]);
      nqesService.getSignatures.mockResolvedValue([]);

      const result = await service.getSignatures(application, repo.manager as any);

      expect(result).toEqual([sesSig, qesSig]);
    });

    it('должен отсортировать подписи по дате', async () => {
      const application = makeEntity(ApplicationEntity, { id: applicationId, spaceId });
      const t1 = new Date('2024-01-01T08:00:00Z');
      const t2 = new Date('2024-01-01T09:00:00Z');
      const t3 = new Date('2024-01-01T10:00:00Z');
      const sig1 = { signedAt: t3 } as any;
      const sig2 = { signedAt: t1 } as any;
      const sig3 = { signedAt: t2 } as any;

      sesService.getSignatures.mockResolvedValue([sig1]);
      qesService.getSignatures.mockResolvedValue([sig2]);
      nqesService.getSignatures.mockResolvedValue([sig3]);

      const result = await service.getSignatures(application, repo.manager as any);

      expect(result).toEqual([sig2, sig3, sig1]);
    });
  });

  describe('[getArchiveByIds]: получение архива заявлений', () => {
    it('должен бросить BadRequestException если ids пустой', async () => {
      await expect(service.getArchiveByIds(spaceId, [])).rejects.toThrow(BadRequestException);
    });
  });
});

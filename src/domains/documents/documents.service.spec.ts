import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';

import { FilesService } from '../../files/files.service';
import { PdfService } from '../../pdf/pdf.service';
import { makeEntity } from '../../shared/tests/make-entity';
import { MockedRepository, mockRepository } from '../../shared/tests/mock-repository';
import { TemplaterService } from '../../templater/templater.service';
import { CommentsService } from '../comments/comments.service';
import { NqesService } from '../nqes/nqes.service';
import { OrganizationEntity } from '../organizations/entities/organization.entity';
import { RelationsService } from '../relations/relations.service';
import { ReviewEntity } from '../reviews/entities/review.entity';
import { ReviewService } from '../reviews/review.service';
import { RoutesService } from '../routes/routes.service';
import { QesService } from '../signatures/qes.service';
import { SesService } from '../signatures/ses.service';
import { UserEntity } from '../users/entities/user.entity';
import { UserRole } from '../users/users.constants';

import { DocumentEntity, DocumentStatus } from './entities/document.entity';
import { DocumentsService } from './documents.service';

describe('[DocumentsService]: сервис документов', () => {
  let service: DocumentsService;
  let repo: MockedRepository<DocumentEntity>;
  let organizationsRepo: MockedRepository<OrganizationEntity>;
  let commentsService: { addDocumentComment: jest.Mock };
  let relationsService: { loadRelatedEntities: jest.Mock };
  let routesService: {
    handleCurrentStage: jest.Mock;
    sendStageNotifications: jest.Mock;
    handleSetResponsible: jest.Mock;
  };
  let sesService: { signDocument: jest.Mock; getSignatures: jest.Mock };
  let qesService: {
    signDocument: jest.Mock;
    getSignatures: jest.Mock;
    findByDocumentId: jest.Mock;
  };
  let nqesService: { getSignatures: jest.Mock; findByDocumentId: jest.Mock };
  let pdfService: { updateSignaturesPage: jest.Mock; generatePdf: jest.Mock };
  let reviewService: { generateSignaturesData: jest.Mock; reviewDocument: jest.Mock };

  const spaceId = 'space-id';
  const documentId = 'document-id';
  const userId = 'user-id';
  const personId = 'person-id';

  beforeEach(async () => {
    repo = mockRepository<DocumentEntity>();
    organizationsRepo = mockRepository<OrganizationEntity>();

    commentsService = { addDocumentComment: jest.fn() };
    relationsService = { loadRelatedEntities: jest.fn() };
    routesService = {
      handleCurrentStage: jest.fn(),
      sendStageNotifications: jest.fn(),
      handleSetResponsible: jest.fn(),
    };
    sesService = {
      signDocument: jest.fn(),
      getSignatures: jest.fn().mockResolvedValue([]),
    };
    qesService = {
      signDocument: jest.fn(),
      getSignatures: jest.fn().mockResolvedValue([]),
      findByDocumentId: jest.fn().mockResolvedValue([]),
    };
    nqesService = {
      getSignatures: jest.fn().mockResolvedValue([]),
      findByDocumentId: jest.fn().mockResolvedValue([]),
    };
    pdfService = {
      updateSignaturesPage: jest.fn(),
      generatePdf: jest.fn(),
    };
    reviewService = {
      generateSignaturesData: jest.fn(),
      reviewDocument: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DocumentsService,
        {
          provide: getRepositoryToken(DocumentEntity),
          useValue: repo,
        },
        {
          provide: getRepositoryToken(OrganizationEntity),
          useValue: organizationsRepo,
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
          provide: ReviewService,
          useValue: reviewService,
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

    service = module.get<DocumentsService>(DocumentsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('[updateInDraft]: обновление документа в черновике', () => {
    it('должен бросить NotFoundException если документ не найден', async () => {
      repo.findOneBy.mockResolvedValue(null);

      await expect(service.updateInDraft(spaceId, documentId, {})).rejects.toThrow(
        NotFoundException,
      );
    });

    it('должен бросить BadRequestException если статус документа не DRAFT', async () => {
      const document = makeEntity(DocumentEntity, {
        id: documentId,
        spaceId,
        status: DocumentStatus.IN_PROCESS,
      });
      repo.findOneBy.mockResolvedValue(document);

      await expect(service.updateInDraft(spaceId, documentId, {})).rejects.toThrow(
        BadRequestException,
      );
    });

    it('должен бросить BadRequestException если организация не найдена', async () => {
      const document = makeEntity(DocumentEntity, {
        id: documentId,
        spaceId,
        status: DocumentStatus.DRAFT,
      });
      repo.findOneBy.mockResolvedValue(document);
      organizationsRepo.exists.mockResolvedValue(false);

      await expect(
        service.updateInDraft(spaceId, documentId, { organizationId: randomUUID() }),
      ).rejects.toThrow(BadRequestException);
    });

    it('должен обновить документ и вернуть его', async () => {
      const document = makeEntity(DocumentEntity, {
        id: documentId,
        spaceId,
        status: DocumentStatus.DRAFT,
        notice: 'старое',
      });
      const updated = makeEntity(DocumentEntity, { ...document, notice: 'новое' });
      repo.findOneBy.mockResolvedValue(document);
      repo.merge.mockReturnValue(updated);
      repo.save.mockResolvedValue(updated);
      repo.findOne.mockResolvedValue(updated);

      const result = await service.updateInDraft(spaceId, documentId, { notice: 'новое' });

      expect(repo.save).toHaveBeenCalledTimes(1);
      expect(result).toEqual(updated);
    });
  });

  describe('[updateNotice]: обновление примечания', () => {
    it('должен бросить NotFoundException если документ не найден', async () => {
      repo.findOneBy.mockResolvedValue(null);

      await expect(service.updateNotice(spaceId, documentId, 'новое')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('должен обновить примечание и вернуть документ', async () => {
      const document = makeEntity(DocumentEntity, { id: documentId, spaceId, notice: null });
      const updated = makeEntity(DocumentEntity, { ...document, notice: 'новое' });
      repo.findOneBy.mockResolvedValue(document);
      repo.merge.mockReturnValue(updated);
      repo.save.mockResolvedValue(updated);
      repo.findOne.mockResolvedValue(updated);

      await service.updateNotice(spaceId, documentId, 'новое');

      expect(repo.save).toHaveBeenCalledTimes(1);
    });
  });

  describe('[deleteMany]: мягкое удаление документов', () => {
    it('должен вернуть количество удалённых документов', async () => {
      const ids = [documentId, randomUUID()];
      repo.softDelete.mockResolvedValue({ affected: 2 });

      const result = await service.deleteMany(spaceId, ids);

      expect(repo.softDelete).toHaveBeenCalledWith(expect.objectContaining({ spaceId }));
      expect(result).toBe(2);
    });
  });

  describe('[addComment]: добавление комментария', () => {
    it('должен бросить BadRequestException если документ не найден', async () => {
      repo.findOneBy.mockResolvedValue(null);

      await expect(
        service.addComment({ spaceId, id: documentId, personId, text: 'текст' }),
      ).rejects.toThrow(BadRequestException);

      expect(commentsService.addDocumentComment).not.toHaveBeenCalled();
    });

    it('должен добавить комментарий и вернуть документ', async () => {
      const document = makeEntity(DocumentEntity, { id: documentId, spaceId });
      repo.findOneBy.mockResolvedValue(document);
      repo.findOne.mockResolvedValue(document);

      await service.addComment({ spaceId, id: documentId, personId, text: 'текст' });

      expect(commentsService.addDocumentComment).toHaveBeenCalledWith(
        documentId,
        personId,
        'текст',
      );
    });
  });

  describe('[reject]: отклонение документа', () => {
    it('должен бросить NotFoundException если документ не найден', async () => {
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(null);

      await expect(service.reject(spaceId, documentId, userId, 'причина')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('должен бросить BadRequestException если документ уже отклонён', async () => {
      const tx = repo.manager.getTransactionManager();
      const document = makeEntity(DocumentEntity, {
        id: documentId,
        spaceId,
        rejectedAt: new Date(),
        externalId: null,
      });
      tx.findOne.mockResolvedValue(document);

      await expect(service.reject(spaceId, documentId, userId, 'причина')).rejects.toThrow(
        'Документ уже был отклонен',
      );
    });

    it('должен отклонить документ и вызвать handleCurrentStage', async () => {
      const tx = repo.manager.getTransactionManager();
      const document = makeEntity(DocumentEntity, {
        id: documentId,
        spaceId,
        rejectedAt: null,
        externalId: null,
      });

      tx.findOne.mockResolvedValueOnce(document).mockResolvedValue(document);
      routesService.handleCurrentStage.mockResolvedValue(undefined);

      await service.reject(spaceId, documentId, userId, 'причина');

      expect(routesService.handleCurrentStage).toHaveBeenCalledWith(
        expect.objectContaining({ id: documentId }),
        userId,
        'reject',
        tx,
      );
    });
  });

  describe('[createAnnulingDocument]: создание документа аннулирования', () => {
    it('должен бросить BadRequestException если у пользователя нет personId', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId: null, role: UserRole.ADMIN });

      await expect(
        service.createAnnulingDocument(spaceId, user, documentId, {
          date: '2024-01-01',
          annulingReason: 'причина',
        }),
      ).rejects.toThrow('user.personId not defined');
    });

    it('должен бросить BadRequestException если роль пользователя не ADMIN и не HR', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId, role: UserRole.EMPLOYEE });

      await expect(
        service.createAnnulingDocument(spaceId, user, documentId, {
          date: '2024-01-01',
          annulingReason: 'причина',
        }),
      ).rejects.toThrow('Этот документ нельзя аннулировать');
    });

    it('должен бросить BadRequestException если документ уже аннулирован', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId, role: UserRole.ADMIN });
      const origDocument = makeEntity(DocumentEntity, {
        id: documentId,
        spaceId,
        annulingDocumentId: randomUUID(),
        annuledDocumentId: null,
        flowStartedAt: new Date(),
        flowCompletedAt: new Date(),
        rejectedAt: null,
      });
      repo.findOne.mockResolvedValue(origDocument);

      await expect(
        service.createAnnulingDocument(spaceId, user, documentId, {
          date: '2024-01-01',
          annulingReason: 'причина',
        }),
      ).rejects.toThrow('Документ уже аннулирован');
    });

    it('должен бросить BadRequestException если нет подписантов', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId, role: UserRole.ADMIN });
      const origDocument = makeEntity(DocumentEntity, {
        id: documentId,
        spaceId,
        annulingDocumentId: null,
        annuledDocumentId: null,
        flowStartedAt: null,
        flowCompletedAt: null,
        rejectedAt: null,
        route: { stages: [] } as any,
      });
      repo.findOne.mockResolvedValue(origDocument);

      await expect(
        service.createAnnulingDocument(spaceId, user, documentId, {
          date: '2024-01-01',
          annulingReason: 'причина',
        }),
      ).rejects.toThrow('Этот документ нельзя аннулировать');
    });
  });

  describe('[reviewAndSignSes]: ознакомление и подпись СЭП', () => {
    it('должен бросить NotFoundException если документ не найден', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId });
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(null);

      await expect(service.reviewAndSignSes(spaceId, documentId, user)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('должен бросить BadRequestException если документооборот не завершён', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId });
      const tx = repo.manager.getTransactionManager();
      const document = makeEntity(DocumentEntity, {
        id: documentId,
        spaceId,
        flowCompletedAt: null,
      });
      tx.findOne.mockResolvedValue(document);

      await expect(service.reviewAndSignSes(spaceId, documentId, user)).rejects.toThrow(
        'Документооборот еще не завершен',
      );
    });

    it('должен бросить NotFoundException если пользователь уже ознакомился', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId });
      const tx = repo.manager.getTransactionManager();
      const document = makeEntity(DocumentEntity, {
        id: documentId,
        spaceId,
        flowCompletedAt: new Date(),
      });
      tx.findOne.mockResolvedValue(document);
      tx.existsBy.mockResolvedValue(true);

      await expect(service.reviewAndSignSes(spaceId, documentId, user)).rejects.toThrow(
        'Пользователь уже ознакомился с документом',
      );

      expect(tx.existsBy).toHaveBeenCalledWith(ReviewEntity, { userId, documentId });
    });

    it('должен подписать и создать запись об ознакомлении', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId });
      const tx = repo.manager.getTransactionManager();
      const printFormFileId = randomUUID();
      const document = makeEntity(DocumentEntity, {
        id: documentId,
        spaceId,
        flowCompletedAt: new Date(),
        printFormFileId,
      });
      const signature = { id: randomUUID() } as any;

      tx.findOne.mockResolvedValueOnce(document).mockResolvedValue(document);
      tx.existsBy.mockResolvedValue(false);
      sesService.signDocument.mockResolvedValue(signature);
      pdfService.updateSignaturesPage.mockResolvedValue(printFormFileId);

      await service.reviewAndSignSes(spaceId, documentId, user);

      expect(sesService.signDocument).toHaveBeenCalledWith(document, user, tx);
      expect(reviewService.reviewDocument).toHaveBeenCalledWith(document, user, signature, tx);
      expect(pdfService.updateSignaturesPage).toHaveBeenCalled();
    });

    it('должен обновить printFormFileId если он изменился', async () => {
      const user = makeEntity(UserEntity, { id: userId, personId });
      const tx = repo.manager.getTransactionManager();
      const oldPrintFormFileId = randomUUID();
      const newPrintFormFileId = randomUUID();
      const document = makeEntity(DocumentEntity, {
        id: documentId,
        spaceId,
        flowCompletedAt: new Date(),
        printFormFileId: oldPrintFormFileId,
      });

      tx.findOne.mockResolvedValueOnce(document).mockResolvedValue(document);
      tx.existsBy.mockResolvedValue(false);
      sesService.signDocument.mockResolvedValue({ id: randomUUID() } as any);
      pdfService.updateSignaturesPage.mockResolvedValue(newPrintFormFileId);

      await service.reviewAndSignSes(spaceId, documentId, user);

      expect(tx.update).toHaveBeenCalledWith(DocumentEntity, document.id, {
        printFormFileId: newPrintFormFileId,
      });
    });
  });

  describe('[getSignatures]: получение подписей документа', () => {
    it('должен вернуть объединённый отсортированный список подписей', async () => {
      const document = makeEntity(DocumentEntity, { id: documentId, spaceId });
      const earlier = new Date('2024-01-01T10:00:00Z');
      const later = new Date('2024-01-01T11:00:00Z');
      const sesSig = { signedAt: earlier } as any;
      const qesSig = { signedAt: later } as any;

      sesService.getSignatures.mockResolvedValue([sesSig]);
      qesService.getSignatures.mockResolvedValue([qesSig]);
      nqesService.getSignatures.mockResolvedValue([]);

      const result = await service.getSignatures(document, repo.manager as any);

      expect(result).toEqual([sesSig, qesSig]);
    });

    it('должен отсортировать подписи по дате', async () => {
      const document = makeEntity(DocumentEntity, { id: documentId, spaceId });
      const t1 = new Date('2024-01-01T08:00:00Z');
      const t2 = new Date('2024-01-01T09:00:00Z');
      const t3 = new Date('2024-01-01T10:00:00Z');
      const sig1 = { signedAt: t3 } as any;
      const sig2 = { signedAt: t1 } as any;
      const sig3 = { signedAt: t2 } as any;

      sesService.getSignatures.mockResolvedValue([sig1]);
      qesService.getSignatures.mockResolvedValue([sig2]);
      nqesService.getSignatures.mockResolvedValue([sig3]);

      const result = await service.getSignatures(document, repo.manager as any);

      expect(result).toEqual([sig2, sig3, sig1]);
    });
  });
});

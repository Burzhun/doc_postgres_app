import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { EntityManager } from 'typeorm';

import { LegalService } from '../../legal/legal.service';
import { makeEntity } from '../../shared/tests/make-entity';
import {
  createMockEntityManager,
  MockedRepository,
  mockRepository,
} from '../../shared/tests/mock-repository';
import { ApplicationEntity } from '../applications/entities/application.entity';
import { DocumentEntity } from '../documents/entities/document.entity';
import { HiringProcessRegulationEntity } from '../hiring/process/entities/hiring-process-regulation.entity';
import { UserEntity } from '../users/entities/user.entity';

import { SesEntity } from './entities/ses.entity';
import { SesService } from './ses.service';

describe('[SesService]: сервис простой электронной подписи', () => {
  let service: SesService;
  let repo: MockedRepository<SesEntity>;
  let legalService: jest.Mocked<LegalService>;
  let em: jest.Mocked<EntityManager>;

  beforeEach(async () => {
    repo = mockRepository<SesEntity>();
    legalService = { generateWredcDataXMLAndSave: jest.fn().mockResolvedValue(undefined) } as any;
    em = createMockEntityManager();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SesService,
        { provide: getRepositoryToken(SesEntity), useValue: repo },
        {
          provide: ConfigService,
          useValue: { get: jest.fn().mockReturnValue('test-secret-key') },
        },
        { provide: LegalService, useValue: legalService },
      ],
    }).compile();

    service = module.get(SesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('[signDocument]: подписание документа', () => {
    it('Должен выбросить BadRequestException, если у пользователя нет personId и hiringCandidateId', async () => {
      const document = makeEntity(DocumentEntity, {
        id: randomUUID(),
        originalFileId: randomUUID(),
      });
      const user = makeEntity(UserEntity, { personId: null, hiringCandidateId: null });

      await expect(
        service.signDocument(document, user, em as unknown as EntityManager),
      ).rejects.toThrow(new BadRequestException('personId and hiringCandidateId not defined'));

      expect(em.save).not.toHaveBeenCalled();
    });

    it('Должен создать подпись документа при наличии personId', async () => {
      const document = makeEntity(DocumentEntity, {
        id: randomUUID(),
        originalFileId: randomUUID(),
      });
      const user = makeEntity(UserEntity, { personId: randomUUID(), hiringCandidateId: null });
      const savedSignature = makeEntity(SesEntity, {
        userId: user.id,
        personId: user.personId,
        documentId: document.id,
      });
      (em.create as jest.Mock).mockReturnValue(savedSignature);
      (em.save as jest.Mock).mockResolvedValue(savedSignature);

      const hash = service.generateSignature(
        `${user.id}:${user.personId}:document:${document.id}:${document.originalFileId}`,
      );

      const result = await service.signDocument(document, user, em as unknown as EntityManager);

      expect(em.create).toHaveBeenCalledWith(
        SesEntity,
        expect.objectContaining({
          userId: user.id,
          personId: user.personId,
          documentId: document.id,
          signedFileId: document.originalFileId,
          signature: hash,
        }),
      );
      expect(em.save).toHaveBeenCalledTimes(1);
      expect(legalService.generateWredcDataXMLAndSave).toHaveBeenCalledWith(document, em);
      expect(result).toBe(savedSignature);
    });

    it('Должен создать подпись документа при наличии hiringCandidateId и отсутствии personId', async () => {
      const document = makeEntity(DocumentEntity, {
        id: randomUUID(),
        originalFileId: randomUUID(),
      });
      const user = makeEntity(UserEntity, { personId: null, hiringCandidateId: randomUUID() });
      const savedSignature = makeEntity(SesEntity, { userId: user.id });
      (em.create as jest.Mock).mockReturnValue(savedSignature);
      (em.save as jest.Mock).mockResolvedValue(savedSignature);

      const result = await service.signDocument(document, user, em as unknown as EntityManager);

      expect(em.create).toHaveBeenCalledWith(
        SesEntity,
        expect.objectContaining({
          hiringCandidateId: user.hiringCandidateId,
          documentId: document.id,
        }),
      );
      expect(result).toBe(savedSignature);
    });
  });

  describe('[signApplication]: подписание заявления', () => {
    it('Должен выбросить BadRequestException, если у пользователя нет personId', async () => {
      const application = makeEntity(ApplicationEntity, {
        id: randomUUID(),
        fileId: randomUUID(),
      });
      const user = makeEntity(UserEntity, { personId: null });

      await expect(
        service.signApplication(application, user, em as unknown as EntityManager),
      ).rejects.toThrow(new BadRequestException('personId not defined'));

      expect(em.save).not.toHaveBeenCalled();
    });

    it('Должен создать подпись заявления и вызвать legalService', async () => {
      const application = makeEntity(ApplicationEntity, {
        id: randomUUID(),
        fileId: randomUUID(),
      });
      const user = makeEntity(UserEntity, { personId: randomUUID() });
      const savedSignature = makeEntity(SesEntity, {
        userId: user.id,
        personId: user.personId,
        applicationId: application.id,
      });
      (em.create as jest.Mock).mockReturnValue(savedSignature);
      (em.save as jest.Mock).mockResolvedValue(savedSignature);

      const result = await service.signApplication(
        application,
        user,
        em as unknown as EntityManager,
      );

      const hash = service.generateSignature(
        `${user.id}:${user.personId}:application:${application.id}:${application.fileId}`,
      );

      expect(em.create).toHaveBeenCalledWith(
        SesEntity,
        expect.objectContaining({
          userId: user.id,
          personId: user.personId,
          applicationId: application.id,
          signedFileId: application.fileId,
          signature: hash,
        }),
      );
      expect(em.save).toHaveBeenCalledTimes(1);
      expect(legalService.generateWredcDataXMLAndSave).toHaveBeenCalledWith(application, em);
      expect(result).toBe(savedSignature);
    });
  });

  describe('[getSignatureByHash]: поиск подписи по хэшу', () => {
    it('Должен вернуть подпись по хэшу', async () => {
      const hash = 'abc123hash';
      const signature = makeEntity(SesEntity, { signature: hash });
      repo.findOneBy.mockResolvedValue(signature);

      const result = await service.getSignatureByHash(hash);

      expect(repo.findOneBy).toHaveBeenCalledWith({ signature: hash });
      expect(result).toBe(signature);
    });

    it('Должен вернуть null, если подпись не найдена', async () => {
      repo.findOneBy.mockResolvedValue(null);

      const result = await service.getSignatureByHash('unknown-hash');

      expect(result).toBeNull();
    });
  });

  describe('[getSignatures]: получение подписей документа/заявления', () => {
    it('Должен искать подписи по applicationId, если передан ApplicationEntity', async () => {
      const application = makeEntity(ApplicationEntity, { id: randomUUID() });
      const signatures = [makeEntity(SesEntity, { applicationId: application.id })];
      (em.find as jest.Mock).mockResolvedValue(signatures);

      const result = await service.getSignatures(application, em as unknown as EntityManager);

      expect(em.find).toHaveBeenCalledWith(
        SesEntity,
        expect.objectContaining({ where: { applicationId: application.id } }),
      );
      expect(result).toBe(signatures);
    });
  });

  describe('[signHiringProcessDocument]: подписание документа процесса найма', () => {
    it('Должен создать и сохранить подпись без вызова legalService', async () => {
      const user = makeEntity(UserEntity, { personId: randomUUID() });
      const regulation = makeEntity(HiringProcessRegulationEntity, {
        documentId: randomUUID(),
        document: makeEntity(DocumentEntity, { originalFileId: randomUUID() }) as any,
        hiringProcess: { candidateId: randomUUID() } as any,
      });
      const savedSignature = makeEntity(SesEntity, { userId: user.id });
      (em.create as jest.Mock).mockReturnValue(savedSignature);
      (em.save as jest.Mock).mockResolvedValue(savedSignature);

      const result = await service.signHiringProcessDocument(
        regulation,
        user,
        em as unknown as EntityManager,
      );

      const hash = service.generateSignature(
        `${user.id}:${regulation.hiringProcess.candidateId}:document:${regulation.documentId}:${regulation.document.originalFileId}`,
      );

      expect(em.create).toHaveBeenCalledWith(
        SesEntity,
        expect.objectContaining({
          userId: user.id,
          signedFileId: regulation.document.originalFileId,
          signature: hash,
        }),
      );
      expect(em.save).toHaveBeenCalledTimes(1);
      expect(legalService.generateWredcDataXMLAndSave).not.toHaveBeenCalled();
      expect(result).toBe(savedSignature);
    });
  });
});

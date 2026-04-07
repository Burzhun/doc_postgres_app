import { BadRequestException } from '@nestjs/common';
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
import { PoaEntity } from '../poas/entities/poa.entity';
import { StatementEntity } from '../statements/entities/statement.entity';
import { StatementAnswerEntity } from '../statements/entities/statement-answer.entity';
import { UserEntity } from '../users/entities/user.entity';

import { QesEntity } from './entities/qes.entity';
import { QesService } from './qes.service';

const makeBaseDto = () => ({
  thumbprint: 'thumb-abc',
  issuer: 'CN=Test CA',
  subject: 'CN=Test User',
  validFrom: new Date('2024-01-01'),
  validTo: new Date('2025-01-01'),
  signedFileId: randomUUID(),
  signatureFileId: randomUUID(),
  signedAt: new Date(),
  poaId: null,
});

describe('[QesService]: сервис квалифицированной электронной подписи', () => {
  let service: QesService;
  let repo: MockedRepository<QesEntity>;
  let legalService: jest.Mocked<LegalService>;
  let em: jest.Mocked<EntityManager>;

  beforeEach(async () => {
    repo = mockRepository<QesEntity>();
    legalService = { generateWredcDataXMLAndSave: jest.fn().mockResolvedValue(undefined) } as any;
    em = createMockEntityManager();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QesService,
        { provide: getRepositoryToken(QesEntity), useValue: repo },
        { provide: LegalService, useValue: legalService },
      ],
    }).compile();

    service = module.get(QesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('[signDocument]: подписание документа КЭП', () => {
    it('Должен выбросить BadRequestException, если у пользователя нет personId', async () => {
      const dto = {
        ...makeBaseDto(),
        document: makeEntity(DocumentEntity, { id: randomUUID() }),
        user: makeEntity(UserEntity, { personId: null }),
      };

      await expect(service.signDocument(dto, em as unknown as EntityManager)).rejects.toThrow(
        new BadRequestException('user.personId not defined'),
      );
      expect(em.save).not.toHaveBeenCalled();
    });

    it('Должен выбросить BadRequestException, если poaId указан, но доверенность не найдена', async () => {
      const dto = {
        ...makeBaseDto(),
        poaId: randomUUID(),
        document: makeEntity(DocumentEntity, { id: randomUUID() }),
        user: makeEntity(UserEntity, { personId: randomUUID() }),
      };
      (em.findOneBy as jest.Mock).mockResolvedValue(null);

      await expect(service.signDocument(dto, em as unknown as EntityManager)).rejects.toThrow(
        new BadRequestException('Не найден xml файл доверенности'),
      );
      expect(em.save).not.toHaveBeenCalled();
    });

    it('Должен выбросить BadRequestException, если доверенность найдена, но нет xmlFileId', async () => {
      const poa = makeEntity(PoaEntity, { id: randomUUID(), xmlFileId: null });
      const dto = {
        ...makeBaseDto(),
        poaId: poa.id,
        document: makeEntity(DocumentEntity, { id: randomUUID() }),
        user: makeEntity(UserEntity, { personId: randomUUID() }),
      };
      (em.findOneBy as jest.Mock).mockResolvedValue(poa);

      await expect(service.signDocument(dto, em as unknown as EntityManager)).rejects.toThrow(
        new BadRequestException('Не найден xml файл доверенности'),
      );
      expect(em.save).not.toHaveBeenCalled();
    });

    it('Должен создать подпись без доверенности (poaId = null)', async () => {
      const document = makeEntity(DocumentEntity, { id: randomUUID() });
      const user = makeEntity(UserEntity, { personId: randomUUID() });
      const savedSignature = makeEntity(QesEntity, { documentId: document.id, poaId: null });
      const dto = { ...makeBaseDto(), document, user };
      (em.create as jest.Mock).mockReturnValue(savedSignature);
      (em.save as jest.Mock).mockResolvedValue(savedSignature);

      const result = await service.signDocument(dto, em as unknown as EntityManager);

      expect(em.create).toHaveBeenCalledWith(
        QesEntity,
        expect.objectContaining({
          userId: user.id,
          personId: user.personId,
          documentId: document.id,
          thumbprint: dto.thumbprint,
          poaId: null,
        }),
      );
      expect(em.save).toHaveBeenCalledTimes(1);
      expect(legalService.generateWredcDataXMLAndSave).toHaveBeenCalledWith(document, em);
      expect(result).toBe(savedSignature);
    });

    it('Должен создать подпись с корректной доверенностью', async () => {
      const poa = makeEntity(PoaEntity, { id: randomUUID(), xmlFileId: randomUUID() });
      const document = makeEntity(DocumentEntity, { id: randomUUID() });
      const user = makeEntity(UserEntity, { personId: randomUUID() });
      const savedSignature = makeEntity(QesEntity, { documentId: document.id, poaId: poa.id });
      const dto = { ...makeBaseDto(), poaId: poa.id, document, user };
      (em.findOneBy as jest.Mock).mockResolvedValue(poa);
      (em.create as jest.Mock).mockReturnValue(savedSignature);
      (em.save as jest.Mock).mockResolvedValue(savedSignature);

      const result = await service.signDocument(dto, em as unknown as EntityManager);

      expect(em.findOneBy).toHaveBeenCalledWith(PoaEntity, { id: poa.id });
      expect(em.create).toHaveBeenCalledWith(QesEntity, expect.objectContaining({ poaId: poa.id }));
      expect(result).toBe(savedSignature);
    });
  });

  describe('[signApplication]: подписание заявления КЭП', () => {
    it('Должен выбросить BadRequestException, если у пользователя нет personId', async () => {
      const dto = {
        ...makeBaseDto(),
        application: makeEntity(ApplicationEntity, { id: randomUUID() }),
        user: makeEntity(UserEntity, { personId: null }),
      };

      await expect(service.signApplication(dto, em as unknown as EntityManager)).rejects.toThrow(
        new BadRequestException('user.personId not defined'),
      );
      expect(em.save).not.toHaveBeenCalled();
    });

    it('Должен выбросить BadRequestException, если poaId указан, но доверенность не найдена', async () => {
      const dto = {
        ...makeBaseDto(),
        poaId: randomUUID(),
        application: makeEntity(ApplicationEntity, { id: randomUUID() }),
        user: makeEntity(UserEntity, { personId: randomUUID() }),
      };
      (em.findOneBy as jest.Mock).mockResolvedValue(null);

      await expect(service.signApplication(dto, em as unknown as EntityManager)).rejects.toThrow(
        new BadRequestException('Не найден xml файл доверенности'),
      );
    });

    it('Должен создать подпись заявления и вызвать legalService', async () => {
      const application = makeEntity(ApplicationEntity, { id: randomUUID() });
      const user = makeEntity(UserEntity, { personId: randomUUID() });
      const savedSignature = makeEntity(QesEntity, { applicationId: application.id });
      const dto = { ...makeBaseDto(), application, user };
      (em.create as jest.Mock).mockReturnValue(savedSignature);
      (em.save as jest.Mock).mockResolvedValue(savedSignature);

      const result = await service.signApplication(dto, em as unknown as EntityManager);

      expect(em.create).toHaveBeenCalledWith(
        QesEntity,
        expect.objectContaining({
          userId: user.id,
          personId: user.personId,
          applicationId: application.id,
          thumbprint: dto.thumbprint,
          poaId: null,
        }),
      );
      expect(legalService.generateWredcDataXMLAndSave).toHaveBeenCalledWith(application, em);
      expect(result).toBe(savedSignature);
    });
  });

  describe('[signStatement]: подписание справки КЭП', () => {
    it('Должен выбросить BadRequestException, если у пользователя нет personId', async () => {
      const dto = {
        ...makeBaseDto(),
        statement: makeEntity(StatementEntity, { id: randomUUID() }),
        answer: makeEntity(StatementAnswerEntity),
        user: makeEntity(UserEntity, { personId: null }),
      };

      await expect(service.signStatement(dto, em as unknown as EntityManager)).rejects.toThrow(
        new BadRequestException('user.personId not defined'),
      );
      expect(em.save).not.toHaveBeenCalled();
    });

    it('Должен создать подпись справки и передать answer в legalService', async () => {
      const statement = makeEntity(StatementEntity, { id: randomUUID() });
      const answer = makeEntity(StatementAnswerEntity);
      const user = makeEntity(UserEntity, { personId: randomUUID() });
      const savedSignature = makeEntity(QesEntity, { statementId: statement.id });
      const dto = { ...makeBaseDto(), statement, answer, user };
      (em.create as jest.Mock).mockReturnValue(savedSignature);
      (em.save as jest.Mock).mockResolvedValue(savedSignature);

      const result = await service.signStatement(dto, em as unknown as EntityManager);

      expect(em.create).toHaveBeenCalledWith(
        QesEntity,
        expect.objectContaining({
          userId: user.id,
          personId: user.personId,
          statementId: statement.id,
          poaId: null,
        }),
      );
      expect(legalService.generateWredcDataXMLAndSave).toHaveBeenCalledWith(statement, em, answer);
      expect(result).toBe(savedSignature);
    });
  });

  describe('[getSignatures]: получение подписей документа/заявления/справки', () => {
    it('Должен найти подписи по documentId для DocumentEntity', async () => {
      const document = makeEntity(DocumentEntity, { id: randomUUID(), creatorId: randomUUID() });
      const signatures = [makeEntity(QesEntity, { documentId: document.id })];
      (em.find as jest.Mock).mockResolvedValueOnce(signatures);

      const result = await service.getSignatures(document, em as unknown as EntityManager);

      expect(em.find).toHaveBeenCalledWith(QesEntity, {
        where: { documentId: document.id },
        relations: { person: true },
        order: { signedAt: 'ASC' },
      });
      expect(result).toBe(signatures);
    });

    it('Должен найти подписи по statementId для StatementEntity', async () => {
      const statement = makeEntity(StatementEntity, { id: randomUUID(), typeId: randomUUID() });
      const signatures = [makeEntity(QesEntity, { statementId: statement.id })];
      (em.find as jest.Mock).mockResolvedValueOnce(signatures);

      const result = await service.getSignatures(statement, em as unknown as EntityManager);

      expect(em.find).toHaveBeenCalledWith(QesEntity, {
        where: { statementId: statement.id },
        relations: { person: true },
        order: { signedAt: 'ASC' },
      });
      expect(result).toBe(signatures);
    });

    it('Должен найти подписи по applicationId для ApplicationEntity', async () => {
      const application = makeEntity(ApplicationEntity, {
        id: randomUUID(),
        employeeId: randomUUID(),
      });
      const signatures = [makeEntity(QesEntity, { applicationId: application.id })];
      (em.find as jest.Mock).mockResolvedValueOnce(signatures);

      const result = await service.getSignatures(application, em as unknown as EntityManager);

      expect(em.find).toHaveBeenCalledWith(QesEntity, {
        where: { applicationId: application.id },
        relations: { person: true },
        order: { signedAt: 'ASC' },
      });
      expect(result).toBe(signatures);
    });
  });
});

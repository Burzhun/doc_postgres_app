import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';

import { makeEntity } from '../../shared/tests/make-entity';
import { MockedRepository, mockRepository } from '../../shared/tests/mock-repository';
import { MintrudDocumentTypeEntity } from '../mintrud-documents-types/entities/mintrud-document-type.entity';

import { DocumentTypeEntity } from './entities/document-type.entity';
import { DocumentsTypesErrors } from './documents-types.constants';
import { DocumentsTypesService } from './documents-types.service';

describe('[DocumentsTypesService]: сервис видов документов', () => {
  let service: DocumentsTypesService;
  let repo: MockedRepository<DocumentTypeEntity>;
  let mintrudRepo: MockedRepository<MintrudDocumentTypeEntity>;

  let spaceId: string;
  let id: string;

  beforeEach(async () => {
    spaceId = randomUUID();
    id = randomUUID();

    repo = mockRepository<DocumentTypeEntity>();
    mintrudRepo = mockRepository<MintrudDocumentTypeEntity>();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DocumentsTypesService,
        { provide: getRepositoryToken(DocumentTypeEntity), useValue: repo },
        { provide: getRepositoryToken(MintrudDocumentTypeEntity), useValue: mintrudRepo },
      ],
    }).compile();

    service = module.get<DocumentsTypesService>(DocumentsTypesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('[create]: Создание вида документа', () => {
    const dto = {
      name: 'Тестовый вид',
      mintrudDocumentTypeId: randomUUID(),
      signingByEmployeeSesEnabled: false,
      substitutorCreationHintEnabled: false,
      visible: true,
      defaultRouteTemplateId: null,
    };

    it('Должен выбросить BadRequestException, если тип Минтруда не найден', async () => {
      mintrudRepo.findOneBy.mockResolvedValue(null);

      await expect(service.create(spaceId, dto)).rejects.toThrow(
        new BadRequestException(DocumentsTypesErrors.MINTRUD_TYPE_NOT_FOUND),
      );
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('Должен создать вид документа и вернуть его с типом Минтруда', async () => {
      const mintrudDocType = makeEntity(MintrudDocumentTypeEntity, {
        id: dto.mintrudDocumentTypeId,
      });
      const saved = makeEntity(DocumentTypeEntity, { ...dto, spaceId, id });

      mintrudRepo.findOneBy
        .mockResolvedValueOnce(mintrudDocType)
        .mockResolvedValueOnce(mintrudDocType);
      repo.create.mockReturnValue(saved);
      repo.save.mockResolvedValue(saved);

      const result = await service.create(spaceId, dto);

      expect(repo.save).toHaveBeenCalledTimes(1);
      expect(result.mintrudDocumentType).toBe(mintrudDocType);
    });
  });

  describe('[update]: Обновление вида документа', () => {
    it('Должен выбросить NotFoundException, если вид документа не найден', async () => {
      repo.findOneBy.mockResolvedValue(null);

      await expect(service.update(spaceId, id, {})).rejects.toThrow(
        new NotFoundException(DocumentsTypesErrors.NOT_FOUND),
      );
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('Должен выбросить BadRequestException, если новый тип Минтруда не найден', async () => {
      const docType = makeEntity(DocumentTypeEntity, { id, spaceId });
      const mintrudDocumentTypeId = randomUUID();

      repo.findOneBy.mockResolvedValue(docType);
      mintrudRepo.existsBy.mockResolvedValue(false);

      await expect(service.update(spaceId, id, { mintrudDocumentTypeId })).rejects.toThrow(
        new BadRequestException(DocumentsTypesErrors.MINTRUD_TYPE_NOT_FOUND),
      );
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('Должен обновить вид документа без смены типа Минтруда', async () => {
      const docType = makeEntity(DocumentTypeEntity, { id, spaceId });
      const updated = { ...docType, name: 'Новое название' };
      const mintrudDocType = makeEntity(MintrudDocumentTypeEntity);

      repo.findOneBy.mockResolvedValue(docType);
      repo.merge.mockReturnValue(updated);
      repo.save.mockResolvedValue(updated);
      mintrudRepo.findOneBy.mockResolvedValue(mintrudDocType);

      const result = await service.update(spaceId, id, { name: 'Новое название' });

      expect(mintrudRepo.existsBy).not.toHaveBeenCalled();
      expect(repo.save).toHaveBeenCalledTimes(1);
      expect(result.mintrudDocumentType).toBe(mintrudDocType);
    });

    it('Должен обновить вид документа со сменой типа Минтруда', async () => {
      const mintrudDocumentTypeId = randomUUID();
      const docType = makeEntity(DocumentTypeEntity, { id, spaceId });
      const updated = { ...docType, mintrudDocumentTypeId };
      const mintrudDocType = makeEntity(MintrudDocumentTypeEntity, { id: mintrudDocumentTypeId });

      repo.findOneBy.mockResolvedValue(docType);
      mintrudRepo.existsBy.mockResolvedValue(true);
      repo.merge.mockReturnValue(updated);
      repo.save.mockResolvedValue(updated);
      mintrudRepo.findOneBy.mockResolvedValue(mintrudDocType);

      const result = await service.update(spaceId, id, { mintrudDocumentTypeId });

      expect(mintrudRepo.existsBy).toHaveBeenCalledWith({ id: mintrudDocumentTypeId });
      expect(repo.save).toHaveBeenCalledTimes(1);
      expect(result.mintrudDocumentType).toBe(mintrudDocType);
    });
  });

  describe('[delete]: Удаление вида документа', () => {
    it('Должен выбросить BadRequestException, если вид документа не найден', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(service.delete(spaceId, id)).rejects.toThrow(
        new BadRequestException(DocumentsTypesErrors.NOT_FOUND),
      );
      expect(repo.softDelete).not.toHaveBeenCalled();
    });

    it('Должен выбросить BadRequestException, если вид документа уже удалён', async () => {
      const docType = makeEntity(DocumentTypeEntity, { id, spaceId, deletedAt: new Date() });
      repo.findOne.mockResolvedValue(docType);

      await expect(service.delete(spaceId, id)).rejects.toThrow(
        new BadRequestException(DocumentsTypesErrors.ALREADY_DELETED),
      );
      expect(repo.softDelete).not.toHaveBeenCalled();
    });

    it('Должен выбросить BadRequestException, если по виду уже созданы документы', async () => {
      const docType = makeEntity(DocumentTypeEntity, {
        id,
        spaceId,
        deletedAt: null,
        documents: [makeEntity(DocumentTypeEntity) as any],
      });
      repo.findOne.mockResolvedValue(docType);

      await expect(service.delete(spaceId, id)).rejects.toThrow(
        new BadRequestException(DocumentsTypesErrors.HAS_DOCUMENTS),
      );
      expect(repo.softDelete).not.toHaveBeenCalled();
    });

    it('Должен выбросить BadRequestException, если softDelete не затронул ни одной строки', async () => {
      const docType = makeEntity(DocumentTypeEntity, {
        id,
        spaceId,
        deletedAt: null,
        documents: [],
      });
      repo.findOne.mockResolvedValue(docType);
      repo.softDelete.mockResolvedValue({ affected: 0, raw: [], generatedMaps: [] });

      await expect(service.delete(spaceId, id)).rejects.toThrow(
        new BadRequestException(DocumentsTypesErrors.DELETE_FAILED),
      );
    });

    it('Должен успешно удалить вид документа', async () => {
      const docType = makeEntity(DocumentTypeEntity, {
        id,
        spaceId,
        deletedAt: null,
        documents: [],
      });
      repo.findOne.mockResolvedValue(docType);
      repo.softDelete.mockResolvedValue({ affected: 1, raw: [], generatedMaps: [] });

      await expect(service.delete(spaceId, id)).resolves.toBeUndefined();

      expect(repo.softDelete).toHaveBeenCalledWith(docType.id);
    });
  });
});

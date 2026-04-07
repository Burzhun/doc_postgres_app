import { HttpModule } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';

import { DocumentEntity, DocumentStatus } from '../../documents/entities/document.entity';
import { HiringRegulationsListErrors } from '../hiring.constants';

import { HiringRegulationsListEntity } from './entities/hiring-regulations-list.entity';
import { HiringRegulationsListService } from './hiring-regulations-lists.service';

describe('HiringRegulationsListService', () => {
  let hiringRegulationsListService: HiringRegulationsListService;
  let mockRepository: any;
  let mockTransaction: any;
  let mockDocumentRepository: any;

  beforeEach(async () => {
    mockTransaction = {
      find: jest.fn(),
    };
    mockRepository = {
      findBy: jest.fn(),
      findOne: jest.fn(),
      find: jest.fn(),
      existsBy: jest.fn(),
      delete: jest.fn(),
      create: jest.fn((entity) => entity),
      save: jest.fn(),
      merge: jest.fn((entity, newData) => ({ ...newData, entity })),
      manager: {
        transaction: jest.fn().mockImplementation(async (cb) => {
          return cb(mockTransaction);
        }),
        find: jest.fn(),
      },
    };
    mockDocumentRepository = {
      find: jest.fn(),
    };
    const module: TestingModule = await Test.createTestingModule({
      imports: [HttpModule],
      providers: [
        ConfigService,
        HiringRegulationsListService,
        {
          provide: getRepositoryToken(HiringRegulationsListEntity),
          useValue: mockRepository,
        },
        {
          provide: getRepositoryToken(DocumentEntity),
          useValue: mockDocumentRepository,
        },
      ],
    }).compile();

    hiringRegulationsListService = module.get<HiringRegulationsListService>(
      HiringRegulationsListService,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('Должен вернуть список регуляторных списков', async () => {
      const spaceId = randomUUID();
      const lists = [{ id: randomUUID() }];
      mockRepository.find.mockResolvedValueOnce(lists);

      const result = await hiringRegulationsListService.findAll(spaceId);

      expect(mockRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({ where: { spaceId } }),
      );
      expect(result).toBe(lists);
    });
  });

  describe('findById', () => {
    it('Должен вернуть список по id', async () => {
      const id = randomUUID();
      const list = { id };
      mockRepository.findOne.mockResolvedValueOnce(list);

      const result = await hiringRegulationsListService.findById(id);

      expect(mockRepository.findOne).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id } }),
      );
      expect(result).toBe(list);
    });
  });

  describe('create', () => {
    it('Создание нового списка - должен создать новый список ЛНА', async () => {
      const spaceId = randomUUID();
      const name = 'list1';
      const documents = [
        {
          id: '1',
          status: DocumentStatus.COMPLETED,
        },
        {
          id: '2',
          status: DocumentStatus.COMPLETED,
        },
      ];

      mockDocumentRepository.find.mockResolvedValueOnce(documents);
      mockRepository.save.mockResolvedValueOnce({
        id: 'newId',
      });

      await hiringRegulationsListService.create(spaceId, {
        description: '',
        documentIds: ['1', '2'],
        name,
      });
      expect(mockRepository.create).toHaveBeenCalledTimes(1);

      expect(mockRepository.save).toHaveBeenCalledTimes(1);

      expect(mockRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          spaceId,
          name,
          documents,
        }),
      );
    });

    it('Создание нового списка - должен вернуть ошибку что документ не найден', async () => {
      const spaceId = randomUUID();
      const name = 'list1';
      const documents = [
        {
          id: '1',
          status: DocumentStatus.COMPLETED,
        },
        {
          id: '3',
          status: DocumentStatus.COMPLETED,
        },
      ];

      mockDocumentRepository.find.mockResolvedValueOnce(documents);

      await expect(async () => {
        await hiringRegulationsListService.create(spaceId, {
          description: '',
          documentIds: ['1', '2'],
          name,
        });
      }).rejects.toThrow(HiringRegulationsListErrors.DOCUMENTS_NOT_FOUND.replace('{ids}', '2'));
      expect(mockRepository.create).not.toHaveBeenCalledTimes(1);
      expect(mockRepository.save).not.toHaveBeenCalledTimes(1);
    });
    it('Создание нового списка - должен вернуть ошибку что документ не завершен', async () => {
      const spaceId = randomUUID();
      const name = 'list1';
      const documents = [
        {
          id: '1',
          status: DocumentStatus.COMPLETED,
        },
        {
          id: '2',
          status: DocumentStatus.IN_PROCESS,
        },
        {
          id: '3',
          status: DocumentStatus.IN_PROCESS,
        },
      ];

      mockDocumentRepository.find.mockResolvedValueOnce(documents);

      await expect(async () => {
        await hiringRegulationsListService.create(spaceId, {
          description: '',
          documentIds: ['1', '2', '3'],
          name,
        });
      }).rejects.toThrow(
        HiringRegulationsListErrors.DOCUMENTS_NOT_COMPLETED.replace('{ids}', '2,3'),
      );
      expect(mockRepository.create).not.toHaveBeenCalledTimes(1);
      expect(mockRepository.save).not.toHaveBeenCalledTimes(1);
    });

    it('Создание нового списка - должен вернуть ошибку что документы повторяются', async () => {
      const spaceId = randomUUID();
      const name = 'list1';
      const documents = [
        {
          id: '1',
          status: DocumentStatus.COMPLETED,
        },
        {
          id: '2',
          status: DocumentStatus.COMPLETED,
        },
        {
          id: '3',
          status: DocumentStatus.COMPLETED,
        },
      ];

      mockDocumentRepository.find.mockResolvedValueOnce(documents);

      await expect(async () => {
        await hiringRegulationsListService.create(spaceId, {
          description: '',
          documentIds: ['1', '2', '2'],
          name,
        });
      }).rejects.toThrow(HiringRegulationsListErrors.DOCUMENTS_REPEATED);
      expect(mockRepository.create).not.toHaveBeenCalledTimes(1);
      expect(mockRepository.save).not.toHaveBeenCalledTimes(1);
    });
  });

  describe('update', () => {
    it('Редактирование списка - должен сохранить новый список ЛНА', async () => {
      const name = 'list1';
      const hiringList = {
        id: 'id1',
        name: 'name1',
        documents: [
          {
            id: '5',
          },
        ],
      };
      const documents = [
        {
          id: '1',
          status: DocumentStatus.COMPLETED,
        },
        {
          id: '2',
          status: DocumentStatus.COMPLETED,
        },
      ];

      mockRepository.findOne.mockResolvedValueOnce(hiringList);
      mockDocumentRepository.find.mockResolvedValueOnce(documents);

      mockRepository.save.mockResolvedValueOnce({
        id: 'newId',
      });

      await hiringRegulationsListService.update('id1', {
        description: '',
        documentIds: ['1', '2'],
        name,
      });
      expect(mockRepository.merge).toHaveBeenCalledTimes(1);

      // Проверяем, что save был вызван с правильными данными
      expect(mockRepository.save).toHaveBeenCalledTimes(1);

      expect(mockRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          name,
          documents,
        }),
      );
    });
    it('Редактирование списка - должен вернуть ошибку что список не найден', async () => {
      const name = 'list1';
      const documents = [
        {
          id: '1',
          status: DocumentStatus.COMPLETED,
        },
        {
          id: '2',
          status: DocumentStatus.COMPLETED,
        },
      ];

      mockRepository.findOne.mockResolvedValueOnce(undefined);
      mockDocumentRepository.find.mockResolvedValueOnce(documents);
      mockRepository.save.mockResolvedValueOnce({
        id: 'newId',
      });

      await expect(async () => {
        await hiringRegulationsListService.update('id2', {
          description: '',
          documentIds: ['1', '2'],
          name,
        });
      }).rejects.toThrow(HiringRegulationsListErrors.NOT_FOUND);
      expect(mockRepository.merge).not.toHaveBeenCalledTimes(1);
      expect(mockRepository.save).not.toHaveBeenCalledTimes(1);
    });
  });

  describe('delete', () => {
    it('Удаление списка', async () => {
      const id = randomUUID();

      const hiringList = {
        id,
        name: 'name1',
        documents: [
          {
            id: '5',
          },
        ],
      };
      mockRepository.findOne.mockResolvedValueOnce(hiringList);

      await hiringRegulationsListService.delete(id);
      expect(mockRepository.findOne).toHaveBeenCalledTimes(1);
      expect(mockRepository.delete).toHaveBeenCalledTimes(1);

      expect(mockRepository.delete).toHaveBeenCalledWith(expect.stringMatching(id));
    });

    it('Удаление списка - должен вернуть ошибку что список не найден', async () => {
      const id = randomUUID();

      mockRepository.findOne.mockResolvedValueOnce(undefined);

      await expect(async () => {
        await hiringRegulationsListService.delete(id);
      }).rejects.toThrow(HiringRegulationsListErrors.NOT_FOUND);

      expect(mockRepository.findOne).toHaveBeenCalledTimes(1);
      expect(mockRepository.delete).not.toHaveBeenCalledTimes(1);
    });
  });
});

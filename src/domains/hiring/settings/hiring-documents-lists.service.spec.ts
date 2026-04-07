import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';

import { DocumentStatus } from '../../documents/entities/document.entity';
import { PersonalDocumentTypeEntity } from '../../personal-documents-types/entities/personal-documents-type.entity';
import { HiringDocumentsListErrors } from '../hiring.constants';

import { HiringDocumentsListEntity } from './entities/hiring-documents-list.entity';
import { HiringDocumentsListService } from './hiring-documents-lists.service';

describe('HiringDocumentsListService', () => {
  let hiringDocumentsListService: HiringDocumentsListService;
  let mockRepository: any;
  let mockDocumentTypeRepository: any;
  let mockTransaction: any;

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
    mockDocumentTypeRepository = {
      find: jest.fn(),
    };
    const module: TestingModule = await Test.createTestingModule({
      imports: [],
      providers: [
        ConfigService,
        HiringDocumentsListService,
        {
          provide: getRepositoryToken(HiringDocumentsListEntity),
          useValue: mockRepository,
        },
        {
          provide: getRepositoryToken(PersonalDocumentTypeEntity),
          useValue: mockDocumentTypeRepository,
        },
      ],
    }).compile();

    hiringDocumentsListService = module.get<HiringDocumentsListService>(HiringDocumentsListService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('Должен вернуть список документальных списков', async () => {
      const spaceId = randomUUID();
      const lists = [{ id: randomUUID() }];
      mockRepository.find.mockResolvedValueOnce(lists);

      const result = await hiringDocumentsListService.findAll(spaceId);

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

      const result = await hiringDocumentsListService.findById(id);

      expect(mockRepository.findOne).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id } }),
      );
      expect(result).toBe(list);
    });
  });

  describe('create', () => {
    it('Создание нового списка - должен создать новый список документов', async () => {
      const spaceId = randomUUID();
      const name = 'list1';
      const personalDocumentTypes = [
        {
          id: '1',
        },
        {
          id: '2',
        },
      ];

      mockDocumentTypeRepository.find.mockResolvedValueOnce(personalDocumentTypes);
      mockRepository.save.mockResolvedValueOnce({
        id: 'newId',
      });

      await hiringDocumentsListService.create(spaceId, {
        description: '',
        personalDocumentTypeIds: ['1', '2'],
        name,
      });
      expect(mockRepository.create).toHaveBeenCalledTimes(1);

      expect(mockRepository.save).toHaveBeenCalledTimes(1);

      expect(mockRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          spaceId,
          name,
          personalDocumentTypes,
        }),
      );
    });

    it('Создание нового списка - должен вернуть ошибку что тип документа не найден', async () => {
      const spaceId = randomUUID();
      const name = 'list1';
      const personalDocumentTypes = [
        {
          id: '1',
        },
        {
          id: '3',
        },
      ];

      mockDocumentTypeRepository.find.mockResolvedValueOnce(personalDocumentTypes);

      await expect(async () => {
        await hiringDocumentsListService.create(spaceId, {
          description: '',
          personalDocumentTypeIds: ['1', '2'],
          name,
        });
      }).rejects.toThrow(HiringDocumentsListErrors.DOCUMENT_TYPES_NOT_FOUND.replace('{ids}', '2'));
      expect(mockRepository.create).not.toHaveBeenCalledTimes(1);
      expect(mockRepository.save).not.toHaveBeenCalledTimes(1);
    });

    it('Создание нового списка - должен вернуть ошибку что типы документов повторяются', async () => {
      const spaceId = randomUUID();
      const name = 'list1';
      const personalDocumentTypes = [
        {
          id: '1',
        },
        {
          id: '2',
        },
        {
          id: '3',
        },
      ];

      mockDocumentTypeRepository.find.mockResolvedValueOnce(personalDocumentTypes);

      await expect(async () => {
        await hiringDocumentsListService.create(spaceId, {
          description: '',
          personalDocumentTypeIds: ['1', '2', '2'],
          name,
        });
      }).rejects.toThrow(HiringDocumentsListErrors.DOCUMENTS_REPEATED);
      expect(mockRepository.create).not.toHaveBeenCalledTimes(1);
      expect(mockRepository.save).not.toHaveBeenCalledTimes(1);
    });
  });

  describe('update', () => {
    it('Редактирование списка - должен сохранить новый список документов', async () => {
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
      const personalDocumentTypes = [
        {
          id: '1',
        },
        {
          id: '2',
        },
      ];

      mockRepository.findOne.mockResolvedValueOnce(hiringList);
      mockDocumentTypeRepository.find.mockResolvedValueOnce(personalDocumentTypes);
      mockRepository.save.mockResolvedValueOnce({
        id: 'newId',
      });

      await hiringDocumentsListService.update('id1', {
        description: '',
        personalDocumentTypeIds: ['1', '2'],
        name,
      });
      expect(mockRepository.merge).toHaveBeenCalledTimes(1);

      // Проверяем, что save был вызван с правильными данными
      expect(mockRepository.save).toHaveBeenCalledTimes(1);

      expect(mockRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          name,
          personalDocumentTypes,
        }),
      );
    });
    it('Редактирование списка - должен вернуть ошибку что список не найден', async () => {
      const name = 'list1';
      const personalDocumentTypes = [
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
      mockDocumentTypeRepository.find.mockResolvedValueOnce(personalDocumentTypes);
      mockRepository.save.mockResolvedValueOnce({
        id: 'newId',
      });

      await expect(async () => {
        await hiringDocumentsListService.update('id2', {
          description: '',
          personalDocumentTypeIds: ['1', '2'],
          name,
        });
      }).rejects.toThrow(HiringDocumentsListErrors.NOT_FOUND);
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

      await hiringDocumentsListService.delete(id);
      expect(mockRepository.findOne).toHaveBeenCalledTimes(1);
      expect(mockRepository.delete).toHaveBeenCalledTimes(1);

      expect(mockRepository.delete).toHaveBeenCalledWith(expect.stringMatching(id));
    });

    it('Удаление списка - должен вернуть ошибку что список не найден', async () => {
      const id = randomUUID();

      mockRepository.findOne.mockResolvedValueOnce(undefined);

      await expect(async () => {
        await hiringDocumentsListService.delete(id);
      }).rejects.toThrow(HiringDocumentsListErrors.NOT_FOUND);

      expect(mockRepository.findOne).toHaveBeenCalledTimes(1);
      expect(mockRepository.delete).not.toHaveBeenCalledTimes(1);
    });
  });
});

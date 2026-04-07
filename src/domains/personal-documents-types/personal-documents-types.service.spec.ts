import { HttpModule } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';

import { generatePersonalDocumentType } from '../../shared/tests/tests_data';

import {
  PersonalDocumentType,
  PersonalDocumentTypeEntity,
} from './entities/personal-documents-type.entity';
import { PersonalDocumentsTypesErrors } from './personal-documents-types.constants';
import { PersonalDocumentsTypesService } from './personal-documents-types.service';

describe('PersonalDocumentsTypesService', () => {
  let personalDocumentsTypesService: PersonalDocumentsTypesService;
  let mockRepository: any;

  beforeEach(async () => {
    mockRepository = {
      findBy: jest.fn(),
      findOneBy: jest.fn(),
      existsBy: jest.fn(),
      delete: jest.fn(),
      create: jest.fn((entity) => entity),
      save: jest.fn(),
    };
    const module: TestingModule = await Test.createTestingModule({
      imports: [HttpModule],
      providers: [
        ConfigService,
        PersonalDocumentsTypesService,
        {
          provide: getRepositoryToken(PersonalDocumentTypeEntity),
          useValue: mockRepository,
        },
      ],
    }).compile();

    personalDocumentsTypesService = module.get<PersonalDocumentsTypesService>(
      PersonalDocumentsTypesService,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('Должен вернуть список типов документов', async () => {
      const spaceId = randomUUID();
      const types = [{ id: randomUUID(), spaceId }];
      mockRepository.findBy.mockResolvedValueOnce(types);

      const result = await personalDocumentsTypesService.findAll(spaceId);

      expect(mockRepository.findBy).toHaveBeenCalledWith({ spaceId });
      expect(result).toBe(types);
    });
  });

  describe('create', () => {
    it('Должен создать новый кастомный тип личного документа', async () => {
      // Arrange
      const spaceId = randomUUID();
      const customName = 'type2';

      mockRepository.existsBy.mockResolvedValueOnce(false);

      await personalDocumentsTypesService.create(spaceId, {
        customName,
      });
      expect(mockRepository.create).toHaveBeenCalledTimes(1);

      // Проверяем, что save был вызван с правильными данными
      expect(mockRepository.save).toHaveBeenCalledTimes(1);

      expect(mockRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          customName,
          code: PersonalDocumentType.CUSTOM,
          spaceId,
        }),
      );
    });

    it('Создание кастомного типа с существующим названием - должен выбросить исключение', async () => {
      const spaceId = randomUUID();
      const customName = 'customType1';

      mockRepository.existsBy.mockResolvedValueOnce(true);

      await expect(async () => {
        await personalDocumentsTypesService.create(spaceId, {
          customName,
        });
      }).rejects.toThrow(PersonalDocumentsTypesErrors.TYPE_EXISTS);

      expect(mockRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('Удаление кастомного типа - должен удалить тип', async () => {
      const spaceId = randomUUID();
      const id = randomUUID();

      mockRepository.findOneBy.mockResolvedValueOnce(
        generatePersonalDocumentType(spaceId, id, 'customType1'),
      );

      await personalDocumentsTypesService.delete(spaceId, id);
      expect(mockRepository.findOneBy).toHaveBeenCalledTimes(1);
      expect(mockRepository.delete).toHaveBeenCalledTimes(1);

      expect(mockRepository.delete).toHaveBeenCalledWith(
        expect.objectContaining({
          id,
          spaceId,
        }),
      );
    });

    it('Удаление системного типа - должен выбросить исключение', async () => {
      const spaceId = randomUUID();
      const id = randomUUID();

      mockRepository.findOneBy.mockResolvedValueOnce(generatePersonalDocumentType(spaceId, id));

      await expect(async () => {
        await personalDocumentsTypesService.delete(spaceId, id);
      }).rejects.toThrow(PersonalDocumentsTypesErrors.DELETE_NOT_ALLOWED);

      expect(mockRepository.findOneBy).toHaveBeenCalledTimes(1);
      expect(mockRepository.delete).not.toHaveBeenCalledTimes(1);
    });
  });
});

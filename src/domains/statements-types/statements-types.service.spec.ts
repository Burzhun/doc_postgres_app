import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { EntityManager } from 'typeorm';

import { FileEntity } from '../../files/entities/file.entity';
import { makeEntity } from '../../shared/tests/make-entity';
import { createMockEntityManager } from '../../shared/tests/mock-repository';
import { TemplateFieldEntity } from '../template-fields/entities/template-field.entity';

import { StatementTypeEntity } from './entities/statement-type.entity';
import { StatementsTypesService } from './statements-types.service';

describe('[StatementsTypesService]: сервис видов справок', () => {
  let service: StatementsTypesService;
  let em: jest.Mocked<EntityManager>;

  beforeEach(async () => {
    em = createMockEntityManager();

    const module: TestingModule = await Test.createTestingModule({
      providers: [StatementsTypesService, { provide: EntityManager, useValue: em }],
    }).compile();

    service = module.get(StatementsTypesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('[create]: создание вида справки', () => {
    const spaceId = randomUUID();

    const makeDto = (
      overrides: Partial<{ requestTemplateFileId: string; templateFields: any[] }> = {},
    ) => ({
      name: 'Справка о доходах',
      active: true,
      requestTemplateFileId: randomUUID(),
      templateFields: [],
      ...overrides,
    });

    it('Должен выбросить BadRequestException, если requestTemplateFileId не существует', async () => {
      em.existsBy.mockResolvedValue(false);

      await expect(service.create(spaceId, makeDto() as any)).rejects.toThrow(
        new BadRequestException('requestTemplateFileId not exists'),
      );

      expect(em.save).not.toHaveBeenCalled();
    });

    it('Должен создать вид справки без полей шаблона', async () => {
      const dto = makeDto({ templateFields: [] });
      const savedType = makeEntity(StatementTypeEntity, { spaceId, name: dto.name });
      const foundType = makeEntity(StatementTypeEntity, { ...savedType, templateFields: [] });

      em.existsBy.mockResolvedValue(true);
      (em.create as jest.Mock).mockReturnValueOnce(savedType);
      em.save.mockResolvedValue(savedType);
      em.findOne.mockResolvedValue(foundType);

      const result = await service.create(spaceId, dto as any);

      expect(em.existsBy).toHaveBeenCalledWith(FileEntity, { id: dto.requestTemplateFileId });
      expect(em.create).toHaveBeenCalledWith(
        StatementTypeEntity,
        expect.objectContaining({ spaceId, system: false }),
      );
      expect(em.save).toHaveBeenCalledTimes(1);
      expect(result).toBe(foundType);
    });

    it('Должен создать вид справки с полями шаблона', async () => {
      const tf1 = { key: 'field1', label: 'Поле 1', type: 'TEXT', required: true, order: 0 };
      const tf2 = { key: 'field2', label: 'Поле 2', type: 'DATE', required: false, order: 1 };
      const dto = makeDto({ templateFields: [tf1, tf2] });

      const mockField1 = makeEntity(TemplateFieldEntity, { key: tf1.key });
      const mockField2 = makeEntity(TemplateFieldEntity, { key: tf2.key });
      const savedType = makeEntity(StatementTypeEntity, {
        spaceId,
        templateFields: [mockField1, mockField2],
      });
      const foundType = makeEntity(StatementTypeEntity, { ...savedType });

      em.existsBy.mockResolvedValue(true);
      (em.create as jest.Mock)
        .mockReturnValueOnce(mockField1)
        .mockReturnValueOnce(mockField2)
        .mockReturnValueOnce(savedType);
      em.save.mockResolvedValue(savedType);
      em.findOne.mockResolvedValue(foundType);

      const result = await service.create(spaceId, dto as any);

      expect(em.create).toHaveBeenCalledWith(TemplateFieldEntity, tf1);
      expect(em.create).toHaveBeenCalledWith(TemplateFieldEntity, tf2);
      expect(em.create).toHaveBeenCalledWith(
        StatementTypeEntity,
        expect.objectContaining({ templateFields: [mockField1, mockField2] }),
      );
      expect(result).toBe(foundType);
    });
  });

  describe('[update]: обновление вида справки', () => {
    const spaceId = randomUUID();

    it('Должен выбросить NotFoundException, если вид справки не найден', async () => {
      em.findOne.mockResolvedValue(null);

      await expect(
        service.update(spaceId, randomUUID(), {
          name: 'name1',
          active: true,
          requestTemplateFileId: '',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('Должен выбросить BadRequestException, если новый requestTemplateFileId не существует', async () => {
      const newFileId = randomUUID();
      const found = makeEntity(StatementTypeEntity, { spaceId, templateFields: [] });

      em.findOne.mockResolvedValue(found);
      em.existsBy.mockResolvedValue(false);

      await expect(
        service.update(spaceId, found.id, {
          name: 'name1',
          active: true,
          requestTemplateFileId: newFileId,
        }),
      ).rejects.toThrow(new BadRequestException('requestTemplateFileId not exists'));
    });

    it('Должен удалить поля шаблона, которых нет в dto', async () => {
      const keepField = makeEntity(TemplateFieldEntity, { key: 'keep' });
      const removeField = makeEntity(TemplateFieldEntity, { key: 'remove' });
      const found = makeEntity(StatementTypeEntity, {
        spaceId,
        templateFields: [keepField, removeField],
      });
      const savedType = makeEntity(StatementTypeEntity, { ...found, templateFields: [keepField] });
      const updatedType = makeEntity(StatementTypeEntity, { ...savedType });

      em.findOne.mockResolvedValueOnce(found).mockResolvedValueOnce(updatedType);
      em.merge.mockReturnValue(savedType);
      em.save.mockResolvedValue(savedType);

      await service.update(spaceId, found.id, {
        templateFields: [{ key: 'keep', label: 'Keep', type: 'TEXT', required: false, order: 0 }],
      } as any);

      expect(em.delete).toHaveBeenCalledWith(TemplateFieldEntity, [removeField]);
    });

    it('Должен слить существующие поля и создать новые', async () => {
      const existingField = makeEntity(TemplateFieldEntity, { key: 'existing' });
      const found = makeEntity(StatementTypeEntity, {
        spaceId,
        templateFields: [existingField],
      });
      const savedType = makeEntity(StatementTypeEntity, { ...found });
      const updatedType = makeEntity(StatementTypeEntity, { ...savedType });

      em.findOne.mockResolvedValueOnce(found).mockResolvedValueOnce(updatedType);
      em.merge.mockReturnValue(savedType);
      em.save.mockResolvedValue(savedType);

      const newFieldDto = { key: 'new', label: 'Новое', type: 'DATE', required: false, order: 1 };
      const existingFieldDto = {
        key: 'existing',
        label: 'Существующее',
        type: 'TEXT',
        required: true,
        order: 0,
      };

      await service.update(spaceId, found.id, {
        templateFields: [existingFieldDto, newFieldDto],
      } as any);

      // existing field — merged, new field — created
      expect(em.merge).toHaveBeenCalledWith(TemplateFieldEntity, existingField, existingFieldDto);
      expect(em.create).toHaveBeenCalledWith(
        TemplateFieldEntity,
        expect.objectContaining({ key: 'new', statementTypeId: found.id }),
      );
    });

    it('Должен обновить вид справки и вернуть результат', async () => {
      const found = makeEntity(StatementTypeEntity, {
        spaceId,
        templateFields: [],
        name: 'Старое',
      });
      const merged = makeEntity(StatementTypeEntity, { ...found, name: 'Новое' });
      const updatedType = makeEntity(StatementTypeEntity, { ...merged });

      em.findOne.mockResolvedValueOnce(found).mockResolvedValueOnce(updatedType);
      em.merge.mockReturnValue(merged);
      em.save.mockResolvedValue(merged);

      const result = await service.update(spaceId, found.id, { name: 'Новое' } as any);

      expect(em.merge).toHaveBeenCalledWith(StatementTypeEntity, found, { name: 'Новое' });
      expect(em.save).toHaveBeenCalledWith(merged);
      expect(result).toBe(updatedType);
    });
  });

  describe('[delete]: удаление вида справки', () => {
    it('Должен вызвать softDelete с корректными параметрами', async () => {
      const spaceId = randomUUID();
      const id = randomUUID();
      em.softDelete.mockResolvedValue({ affected: 1 } as any);

      await service.delete(spaceId, id);

      expect(em.softDelete).toHaveBeenCalledWith(StatementTypeEntity, {
        spaceId,
        id,
        system: false,
      });
    });
  });
});

import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { EntityManager } from 'typeorm';

import { FileEntity } from '../../files/entities/file.entity';
import { makeEntity } from '../../shared/tests/make-entity';
import { createMockEntityManager } from '../../shared/tests/mock-repository';
import { MintrudDocumentTypeEntity } from '../mintrud-documents-types/entities/mintrud-document-type.entity';
import { TemplateFieldEntity } from '../template-fields/entities/template-field.entity';

import {
  ApplicationAttachmentsMode,
  ApplicationTypeCategory,
  ApplicationTypeEntity,
} from './entities/application-type.entity';
import { ApplicationTypeOrganizationEntity } from './entities/application-type-organization.entity';
import { ApplicationTypeErrors } from './application-types.constants';
import { ApplicationsTypesService } from './applications-types.service';

describe('[ApplicationsTypesService]: сервис видов заявлений', () => {
  let service: ApplicationsTypesService;
  let em: jest.Mocked<EntityManager>;

  beforeEach(async () => {
    em = createMockEntityManager();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ApplicationsTypesService,
        {
          provide: EntityManager,
          useValue: em,
        },
      ],
    }).compile();

    service = module.get(ApplicationsTypesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('[create]: создание вида заявления', () => {
    const spaceId = 'space-id';

    it('Должен кинуть ошибку, если mintrudDocumentTypeId не существует', async () => {
      const dto: any = {
        name: 'Заявление',
        active: true,
        signingByEmployeeSesEnabled: true,
        substitutorCreationHintEnabled: false,
        allowRetroactively: false,
        attachmentsMode: ApplicationAttachmentsMode.OPTIONAL,
        attachmentsHint: null,
        mintrudDocumentTypeId: 'mintrud-id',
        routeTemplateId: 'route-tpl-id',
        defaultTemplateFileId: 'file-id',
        templateFields: [],
      };

      (em.existsBy as jest.Mock).mockResolvedValueOnce(false); // MintrudDocumentTypeEntity

      await expect(service.create(spaceId, dto)).rejects.toThrow(
        new BadRequestException(ApplicationTypeErrors.MINTRUD_DOCUMENT_TYPE_NOT_EXISTS),
      );

      expect(em.existsBy).toHaveBeenCalledWith(MintrudDocumentTypeEntity, {
        id: dto.mintrudDocumentTypeId,
      });
    });

    it('Должен кинуть ошибку, если defaultTemplateFileId не существует', async () => {
      const dto: any = {
        name: 'Заявление',
        active: true,
        signingByEmployeeSesEnabled: true,
        substitutorCreationHintEnabled: false,
        allowRetroactively: false,
        attachmentsMode: ApplicationAttachmentsMode.OPTIONAL,
        attachmentsHint: null,
        mintrudDocumentTypeId: 'mintrud-id',
        routeTemplateId: 'route-tpl-id',
        defaultTemplateFileId: 'file-id',
        templateFields: [],
      };

      (em.existsBy as jest.Mock)
        .mockResolvedValueOnce(true) // MintrudDocumentTypeEntity
        .mockResolvedValueOnce(false); // FileEntity

      await expect(service.create(spaceId, dto)).rejects.toThrow(
        new BadRequestException(ApplicationTypeErrors.DEFAULT_TEMPLATE_FILE_NOT_EXISTS),
      );

      expect(em.existsBy).toHaveBeenNthCalledWith(1, MintrudDocumentTypeEntity, {
        id: dto.mintrudDocumentTypeId,
      });
      expect(em.existsBy).toHaveBeenNthCalledWith(2, FileEntity, {
        id: dto.defaultTemplateFileId,
      });
    });

    it('Должен создать вид заявления категории CUSTOM, сохранить и вернуть через findById', async () => {
      const dto: any = {
        name: 'Заявление на отпуск',
        active: true,
        signingByEmployeeSesEnabled: true,
        substitutorCreationHintEnabled: false,
        allowRetroactively: false,
        attachmentsMode: ApplicationAttachmentsMode.OPTIONAL,
        attachmentsHint: null,
        mintrudDocumentTypeId: 'mintrud-id',
        routeTemplateId: 'route-tpl-id',
        defaultTemplateFileId: 'file-id',
        templateFields: [
          { key: 'f1', label: 'Поле 1' },
          { key: 'f2', label: 'Поле 2' },
        ],
      };

      (em.existsBy as jest.Mock)
        .mockResolvedValueOnce(true) // MintrudDocumentTypeEntity
        .mockResolvedValueOnce(true); // FileEntity

      (em.create as jest.Mock).mockImplementation((Entity: any, data: any) =>
        makeEntity(Entity, data),
      );

      const createdType = makeEntity(ApplicationTypeEntity, {
        id: 'app-type-id',
        ...dto,
        spaceId,
        category: ApplicationTypeCategory.CUSTOM,
      });

      (em.save as jest.Mock).mockResolvedValue(createdType);

      const foundAfterSave = makeEntity(ApplicationTypeEntity, {
        id: 'app-type-id',
        spaceId,
        name: dto.name,
      });

      const findByIdSpy = jest.spyOn(service, 'findById').mockResolvedValue(foundAfterSave as any);

      const result = await service.create(spaceId, dto);

      // Создание полей шаблона
      expect(em.create).toHaveBeenCalledWith(
        TemplateFieldEntity,
        expect.objectContaining(dto.templateFields[0]),
      );

      // Создание ApplicationTypeEntity с нужными полями
      expect(em.create).toHaveBeenCalledWith(
        ApplicationTypeEntity,
        expect.objectContaining({
          name: dto.name,
          spaceId,
          category: ApplicationTypeCategory.CUSTOM,
        }),
      );

      expect(em.save).toHaveBeenCalledWith(
        expect.objectContaining({
          name: dto.name,
          spaceId,
          category: ApplicationTypeCategory.CUSTOM,
        }),
      );

      expect(findByIdSpy).toHaveBeenCalledWith(spaceId, createdType.id);
      expect(result).toBe(foundAfterSave);
    });
  });

  describe('[update]: обновление вида заявления', () => {
    const spaceId = 'space-id';
    const id = 'app-type-id';

    it('Должен кинуть NotFoundException, если вид заявления не найден', async () => {
      jest.spyOn(service, 'findById').mockResolvedValueOnce(null as any);

      await expect(service.update(spaceId, id, {} as any)).rejects.toThrow(new NotFoundException());
    });

    it('Должен кинуть ошибку, если новый mintrudDocumentTypeId не существует', async () => {
      const found = makeEntity(ApplicationTypeEntity, {
        id,
        spaceId,
        category: ApplicationTypeCategory.CUSTOM,
      });

      jest.spyOn(service, 'findById').mockResolvedValueOnce(found as any);

      const dto: any = {
        mintrudDocumentTypeId: 'new-mintrud-id',
      };

      (em.existsBy as jest.Mock).mockResolvedValueOnce(false);

      await expect(service.update(spaceId, id, dto)).rejects.toThrow(
        new BadRequestException(ApplicationTypeErrors.MINTRUD_DOCUMENT_TYPE_NOT_EXISTS),
      );

      expect(em.existsBy).toHaveBeenCalledWith(MintrudDocumentTypeEntity, {
        id: dto.mintrudDocumentTypeId,
      });
    });

    it('Должен кинуть ошибку, если новый defaultTemplateFileId не существует', async () => {
      const found = makeEntity(ApplicationTypeEntity, {
        id,
        spaceId,
        category: ApplicationTypeCategory.CUSTOM,
      });

      jest.spyOn(service, 'findById').mockResolvedValueOnce(found as any);

      const dto: any = {
        defaultTemplateFileId: 'new-file-id',
      };

      (em.existsBy as jest.Mock).mockResolvedValueOnce(false); // FileEntity

      await expect(service.update(spaceId, id, dto)).rejects.toThrow(
        new BadRequestException(ApplicationTypeErrors.DEFAULT_TEMPLATE_FILE_NOT_EXISTS),
      );

      expect(em.existsBy).toHaveBeenCalledWith(FileEntity, {
        id: dto.defaultTemplateFileId,
      });
    });

    it('Должен обновить organizationsTemplates и templateFields для пользовательского вида', async () => {
      const existingOrgTpl1 = makeEntity(ApplicationTypeOrganizationEntity, {
        id: 'orgTpl1',
      });
      const existingOrgTpl2 = makeEntity(ApplicationTypeOrganizationEntity, {
        id: 'orgTpl2',
      });

      const existingField1 = makeEntity(TemplateFieldEntity, {
        id: 'tf1',
        key: 'f1',
        name: 'Old 1',
      });
      const existingField2 = makeEntity(TemplateFieldEntity, {
        id: 'tf2',
        key: 'f2',
        name: 'Old 2',
      });

      const found = makeEntity(ApplicationTypeEntity, {
        id,
        spaceId,
        category: ApplicationTypeCategory.CUSTOM,
        organizationsTemplates: [existingOrgTpl1, existingOrgTpl2],
        templateFields: [existingField1, existingField2],
        defaultTemplateFile: makeEntity(FileEntity, { id: 'file-1' }),
      });

      jest.spyOn(service, 'findById').mockResolvedValueOnce(found as any);

      const dto: any = {
        organizationsTemplates: [{ organizationId: 'org1', isDefault: true }],
        templateFields: [
          { key: 'f2', label: 'New label 2' }, // обновляем существующее
          { key: 'f3', label: 'New field 3' }, // создаём новое
        ],
        name: 'Updated name',
      };

      (em.create as jest.Mock).mockImplementation((Entity: any, data: any) =>
        makeEntity(Entity, data),
      );
      (em.merge as jest.Mock).mockImplementation((_Entity: any, target: any, patch: any) =>
        Object.assign(target, patch),
      );

      const saved = makeEntity(ApplicationTypeEntity, { id, spaceId });
      (em.save as jest.Mock).mockResolvedValue(saved);

      const afterUpdate = makeEntity(ApplicationTypeEntity, {
        id,
        spaceId,
        name: dto.name,
      });

      const findByIdSpy = jest.spyOn(service, 'findById').mockResolvedValueOnce(afterUpdate as any);

      await service.update(spaceId, id, dto);

      // забираем аргумент, который реально ушёл в БД
      const saveCall = (em.save as jest.Mock).mock.calls[0][0] as ApplicationTypeEntity;

      // 1. organizationsTemplates
      expect(em.delete).toHaveBeenCalledWith(ApplicationTypeOrganizationEntity, [
        existingOrgTpl1,
        existingOrgTpl2,
      ]);

      expect(saveCall.organizationsTemplates).toHaveLength(1);
      expect(saveCall.organizationsTemplates![0]).toEqual(
        expect.objectContaining({
          organizationId: 'org1',
          applicationTypeId: id,
        }),
      );

      // 2. templateFields: f1 удалён, f2 обновлён, f3 создан
      expect(em.delete).toHaveBeenCalledWith(TemplateFieldEntity, [existingField1]);

      expect(saveCall.templateFields).toHaveLength(2);
      const byKey = Object.fromEntries((saveCall.templateFields || []).map((f) => [f.key, f]));

      expect(Object.keys(byKey).sort()).toEqual(['f2', 'f3']);
      expect(byKey['f2']).toEqual(
        expect.objectContaining({
          key: 'f2',
          label: 'New label 2',
        }),
      );
      expect(byKey['f3']).toEqual(
        expect.objectContaining({
          key: 'f3',
          label: 'New field 3',
          applicationTypeId: id,
        }),
      );

      // 3. defaultTemplateFile должен быть убран перед save
      expect((saveCall as any).defaultTemplateFile).toBeUndefined();

      // 4. findById после сохранения
      expect(findByIdSpy).toHaveBeenCalledWith(spaceId, saved.id, em);
    });

    it('Не должен трогать organizationsTemplates, если категория не CUSTOM', async () => {
      const found = makeEntity(ApplicationTypeEntity, {
        id,
        spaceId,
        category: ApplicationTypeCategory.ANNUAL_PAID_VACATION,
        organizationsTemplates: [makeEntity(ApplicationTypeOrganizationEntity, { id: 'orgTpl' })],
      });

      jest.spyOn(service, 'findById').mockResolvedValueOnce(found as any);

      const dto: any = {
        organizationsTemplates: [{ organizationId: 'org1', isDefault: true }],
      };

      (em.merge as jest.Mock).mockImplementation((_Entity: any, target: any, patch: any) =>
        Object.assign(target, patch),
      );
      (em.save as jest.Mock).mockResolvedValue(found);

      jest.spyOn(service, 'findById').mockResolvedValueOnce(found as any);

      await service.update(spaceId, id, dto);

      // delete(ApplicationTypeOrganizationEntity, ...) не должен вызываться
      expect(em.delete).not.toHaveBeenCalledWith();
    });
  });

  describe('[findById]: поиск по id', () => {
    it('Должен вызвать findOne с правильными relations и order', async () => {
      const spaceId = 'space-id';
      const id = 'type-id';

      const found = makeEntity(ApplicationTypeEntity, { id, spaceId });

      (em.findOne as jest.Mock).mockResolvedValue(found);

      const result = await service.findById(spaceId, id);

      expect(em.findOne).toHaveBeenCalledWith(ApplicationTypeEntity, {
        where: { spaceId, id },
        relations: {
          mintrudDocumentType: true,
          defaultTemplateFile: true,
          organizationsTemplates: true,
          templateFields: true,
        },
        order: { createdAt: 'DESC' },
      });

      expect(result).toBe(found);
    });
  });

  describe('[delete]: удаление вида заявления', () => {
    const spaceId = 'space-id';
    const id = 'type-id';

    it('Должен кинуть ошибку, если вид заявления не найден', async () => {
      (em.findOne as jest.Mock).mockResolvedValue(null);

      await expect(service.delete(spaceId, id)).rejects.toThrow(
        new BadRequestException(ApplicationTypeErrors.NOT_FOUND),
      );
    });

    it('Должен кинуть ошибку, если вид заявления уже удален', async () => {
      const type = makeEntity(ApplicationTypeEntity, {
        id,
        spaceId,
        deletedAt: new Date(),
      });

      (em.findOne as jest.Mock).mockResolvedValue(type);

      await expect(service.delete(spaceId, id)).rejects.toThrow(
        new BadRequestException(ApplicationTypeErrors.ALREADY_DELETED),
      );
    });

    it('Должен кинуть ошибку, если вид заявления не CUSTOM', async () => {
      const type = makeEntity(ApplicationTypeEntity, {
        id,
        spaceId,
        deletedAt: null,
        category: ApplicationTypeCategory.ANNUAL_PAID_VACATION,
      });

      (em.findOne as jest.Mock).mockResolvedValue(type);

      await expect(service.delete(spaceId, id)).rejects.toThrow(
        new BadRequestException(ApplicationTypeErrors.NOT_DELETABLE),
      );
    });

    it('Должен кинуть ошибку, если по виду уже есть заявления', async () => {
      const type = makeEntity(ApplicationTypeEntity, {
        id,
        spaceId,
        deletedAt: null,
        category: ApplicationTypeCategory.CUSTOM,
        applications: [{ id: 'app-1' }] as any,
      });

      (em.findOne as jest.Mock).mockResolvedValue(type);

      await expect(service.delete(spaceId, id)).rejects.toThrow(
        new BadRequestException(ApplicationTypeErrors.HAS_APPLICATIONS),
      );
    });

    it('Должен выполнить softDelete и кинуть ошибку, если affected = 0', async () => {
      const type = makeEntity(ApplicationTypeEntity, {
        id,
        spaceId,
        deletedAt: null,
        category: ApplicationTypeCategory.CUSTOM,
        applications: [],
      });

      (em.findOne as jest.Mock).mockResolvedValue(type);
      (em.softDelete as jest.Mock).mockResolvedValue({ affected: 0 });

      await expect(service.delete(spaceId, id)).rejects.toThrow(
        new BadRequestException(ApplicationTypeErrors.DELETE_FAILED),
      );

      expect(em.softDelete).toHaveBeenCalledWith(ApplicationTypeEntity, type.id);
    });

    it('Должен успешно удалить вид заявления через softDelete', async () => {
      const type = makeEntity(ApplicationTypeEntity, {
        id,
        spaceId,
        deletedAt: null,
        category: ApplicationTypeCategory.CUSTOM,
        applications: [],
      });

      (em.findOne as jest.Mock).mockResolvedValue(type);
      (em.softDelete as jest.Mock).mockResolvedValue({ affected: 1 });

      await expect(service.delete(spaceId, id)).resolves.toBeUndefined();

      expect(em.softDelete).toHaveBeenCalledWith(ApplicationTypeEntity, type.id);
    });
  });
});

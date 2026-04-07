import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { makeEntity } from '../../shared/tests/make-entity';
import { MockedRepository, mockRepository } from '../../shared/tests/mock-repository';
import { OrganizationEntity } from '../organizations/entities/organization.entity';
import { SpacesService } from '../spaces/spaces.service';

import { CreateRouteTemplateDto } from './dto/create-route-template.dto';
import { UpdateRouteTemplateDto } from './dto/update-route-template.dto';
import { RouteTemplateEntity, RouteType } from './entities/route-template.entity';
import { StageTemplateEntity } from './entities/stage-template.entity';
import { RouteTemplatErrors } from './routes-templates.constants';
import { RoutesTemplatesService } from './routes-templates.service';

describe('[RoutesTemplatesService]: сервис шаблонов маршрутов', () => {
  let service: RoutesTemplatesService;

  let routesRepo: MockedRepository<RouteTemplateEntity>;
  let organizationsRepo: MockedRepository<OrganizationEntity>;
  let spacesService: { checkIfExistsOrThrow: jest.Mock };

  const spaceId = 'space-id';
  const routeId = 'route-id';
  const organizationId = 'org-id';

  beforeEach(async () => {
    routesRepo = mockRepository<RouteTemplateEntity>();
    organizationsRepo = mockRepository<OrganizationEntity>();
    spacesService = {
      checkIfExistsOrThrow: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RoutesTemplatesService,
        {
          provide: getRepositoryToken(RouteTemplateEntity),
          useValue: routesRepo,
        },
        {
          provide: getRepositoryToken(OrganizationEntity),
          useValue: organizationsRepo,
        },
        {
          provide: SpacesService,
          useValue: spacesService,
        },
      ],
    }).compile();

    service = module.get<RoutesTemplatesService>(RoutesTemplatesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('[create]: создание шаблона', () => {
    it('Должен создать шаблон и вернуть его через findById, если организация существует', async () => {
      const dto: CreateRouteTemplateDto = {
        name: 'Route 1',
        organizationId,
        stages: [],
      } as any;

      spacesService.checkIfExistsOrThrow.mockResolvedValue(undefined);
      organizationsRepo.existsBy.mockResolvedValue(true);

      const created = makeEntity(RouteTemplateEntity, {
        id: routeId,
        spaceId,
        name: dto.name,
      });

      routesRepo.create.mockReturnValue(created);
      routesRepo.save.mockResolvedValue(created);

      const found = makeEntity(RouteTemplateEntity, {
        id: routeId,
        spaceId,
        name: dto.name,
      });

      const findByIdSpy = jest.spyOn(service, 'findById').mockResolvedValue(found as any);

      const result = await service.create(spaceId, dto);

      expect(spacesService.checkIfExistsOrThrow).toHaveBeenCalledWith(spaceId);
      expect(organizationsRepo.existsBy).toHaveBeenCalledWith({
        id: dto.organizationId,
        spaceId,
      });

      expect(routesRepo.create).toHaveBeenCalledWith({
        ...dto,
        spaceId,
      });
      expect(routesRepo.save).toHaveBeenCalledWith(created);

      expect(findByIdSpy).toHaveBeenCalledWith(spaceId, created.id);
      expect(result).toEqual(found);
    });

    it('Должен бросить ошибку, если организация с указанным id не найдена', async () => {
      const dto: CreateRouteTemplateDto = {
        name: 'Route 1',
        organizationId,
        stages: [],
      } as any;

      spacesService.checkIfExistsOrThrow.mockResolvedValue(undefined);
      organizationsRepo.existsBy.mockResolvedValue(false);

      await expect(service.create(spaceId, dto)).rejects.toThrow(
        new BadRequestException(RouteTemplatErrors.ORG_NOT_FOUND),
      );

      expect(routesRepo.create).not.toHaveBeenCalled();
      expect(routesRepo.save).not.toHaveBeenCalled();
    });

    it('Не должен проверять организацию, если organizationId не задан', async () => {
      const dto: CreateRouteTemplateDto = {
        name: 'Route 1',
        organizationId: undefined,
        stages: [],
      } as any;

      spacesService.checkIfExistsOrThrow.mockResolvedValue(undefined);

      const created = makeEntity(RouteTemplateEntity, {
        id: routeId,
        spaceId,
        name: dto.name,
      });

      routesRepo.create.mockReturnValue(created);
      routesRepo.save.mockResolvedValue(created);

      const findByIdSpy = jest.spyOn(service, 'findById').mockResolvedValue(created as any);

      await service.create(spaceId, dto);

      expect(organizationsRepo.existsBy).not.toHaveBeenCalled();
      expect(findByIdSpy).toHaveBeenCalled();
    });
  });

  describe('[update]: обновление шаблона', () => {
    it('Должен обновить шаблон, синхронизировать этапы и вернуть обновленный роут', async () => {
      const tx = routesRepo.manager.getTransactionManager();

      const existingStage1 = makeEntity(StageTemplateEntity, { id: 's1', order: 1 });
      const existingStage2 = makeEntity(StageTemplateEntity, { id: 's2', order: 2 });

      const route = makeEntity(RouteTemplateEntity, {
        id: routeId,
        spaceId,
        stages: [existingStage1, existingStage2],
      });

      tx.findOne.mockResolvedValue(route);
      tx.existsBy.mockResolvedValue(true);

      const dto: UpdateRouteTemplateDto = {
        name: 'Updated name',
        organizationId,
        active: true,
        signingObjectType: RouteType.DOCUMENT,
        stages: [
          {
            id: 's1', // остаётся, будет merge
            order: 1,
            placeholder: null,
            multipleSigners: false,
          } as any,
          {
            id: undefined, // новый этап
            order: 3,
            placeholder: null,
            multipleSigners: false,
          } as any,
        ],
      };

      const finalRoute = makeEntity(RouteTemplateEntity, {
        id: routeId,
        spaceId,
        name: dto.name,
      });

      const findByIdSpy = jest.spyOn(service, 'findById').mockResolvedValue(finalRoute as any);

      const result = await service.update(spaceId, routeId, dto);

      // expect(spacesService.checkIfExistsOrThrow).toHaveBeenCalledWith(spaceId, em);

      expect(tx.existsBy).toHaveBeenCalledWith(OrganizationEntity, {
        id: dto.organizationId,
        spaceId,
      });

      expect(tx.findOne).toHaveBeenCalledWith(RouteTemplateEntity, {
        where: { spaceId, id: routeId },
        relations: { stages: true },
      });

      // существующий этап s2 должен быть удален
      expect(tx.delete).toHaveBeenCalledWith(StageTemplateEntity, ['s2']);

      // роут должен быть сохранен
      expect(tx.save).toHaveBeenCalledWith(
        RouteTemplateEntity,
        expect.objectContaining({
          id: routeId,
          name: dto.name,
        }),
      );

      // findById вызывается с checkSpaceId=false и нашим em
      expect(findByIdSpy).toHaveBeenCalledWith(spaceId, routeId, false, tx);

      expect(result).toEqual(finalRoute);
    });

    it('Должен бросить ошибку, если организация не найдена при обновлении', async () => {
      const tx = routesRepo.manager.getTransactionManager();
      tx.existsBy.mockResolvedValue(false);

      const dto: UpdateRouteTemplateDto = {
        name: 'Updated name',
        organizationId,
        stages: [],
      } as any;

      await expect(service.update(spaceId, routeId, dto)).rejects.toThrow(
        new BadRequestException(RouteTemplatErrors.ORG_NOT_FOUND),
      );

      expect(tx.findOne).not.toHaveBeenCalled();
      expect(tx.save).not.toHaveBeenCalled();
    });

    it('Должен бросить NotFoundException, если шаблон маршрута не найден при обновлении', async () => {
      const tx = routesRepo.manager.getTransactionManager();
      tx.existsBy.mockResolvedValue(true);
      tx.findOne.mockResolvedValue(null);

      const dto: UpdateRouteTemplateDto = {
        name: 'Updated name',
        organizationId,
        stages: [],
      } as any;

      await expect(service.update(spaceId, routeId, dto)).rejects.toThrow(NotFoundException);

      expect(tx.save).not.toHaveBeenCalled();
    });
  });

  describe('[delete]: удаление шаблона', () => {
    it('Должен бросить ошибку, если шаблон не найден', async () => {
      routesRepo.findOne.mockResolvedValue(null);

      await expect(service.delete(spaceId, routeId)).rejects.toThrow(
        new BadRequestException(RouteTemplatErrors.TEMPLATE_NOT_FOUND),
      );

      expect(routesRepo.softDelete).not.toHaveBeenCalled();
    });

    it('Должен бросить ошибку, если шаблон уже удален', async () => {
      const template = makeEntity(RouteTemplateEntity, {
        id: routeId,
        spaceId,
        deletedAt: new Date(),
        documentsTypesAsDefault: [],
        applicationTypesAsDefault: [],
      });

      routesRepo.findOne.mockResolvedValue(template);

      await expect(service.delete(spaceId, routeId)).rejects.toThrow(
        new BadRequestException(RouteTemplatErrors.TEMPLATE_DELETED),
      );

      expect(routesRepo.softDelete).not.toHaveBeenCalled();
    });

    it('Должен запретить удаление, если шаблон привязан к видам документов/заявлений', async () => {
      const template = makeEntity(RouteTemplateEntity, {
        id: routeId,
        spaceId,
        deletedAt: null,
        documentsTypesAsDefault: [{} as any],
        applicationTypesAsDefault: [],
      });

      routesRepo.findOne.mockResolvedValue(template);

      await expect(service.delete(spaceId, routeId)).rejects.toThrow(
        new BadRequestException(RouteTemplatErrors.TEMPLATE_USED),
      );

      expect(routesRepo.softDelete).not.toHaveBeenCalled();
    });

    it('Должен мягко удалить шаблон, если ограничений нет и операция прошла успешно', async () => {
      const template = makeEntity(RouteTemplateEntity, {
        id: routeId,
        spaceId,
        deletedAt: null,
        documentsTypesAsDefault: [],
        applicationTypesAsDefault: [],
      });

      routesRepo.findOne.mockResolvedValue(template);
      routesRepo.softDelete.mockResolvedValue({ affected: 1 });

      await expect(service.delete(spaceId, routeId)).resolves.not.toThrow();

      expect(routesRepo.softDelete).toHaveBeenCalledWith(template.id);
    });

    it('Должен бросить ошибку, если softDelete не затронул ни одной записи', async () => {
      const template = makeEntity(RouteTemplateEntity, {
        id: routeId,
        spaceId,
        deletedAt: null,
        documentsTypesAsDefault: [],
        applicationTypesAsDefault: [],
      });

      routesRepo.findOne.mockResolvedValue(template);
      routesRepo.softDelete.mockResolvedValue({ affected: 0 });

      await expect(service.delete(spaceId, routeId)).rejects.toThrow(
        new BadRequestException(RouteTemplatErrors.DELETE_ERROR),
      );
    });
  });
});

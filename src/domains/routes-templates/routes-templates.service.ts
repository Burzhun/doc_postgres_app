import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { OrganizationEntity } from '../organizations/entities/organization.entity';
import { SpacesService } from '../spaces/spaces.service';

import { CreateRouteTemplateDto } from './dto/create-route-template.dto';
import { UpdateRouteTemplateDto } from './dto/update-route-template.dto';
import { RouteTemplateEntity } from './entities/route-template.entity';
import { StageTemplateEntity } from './entities/stage-template.entity';
import { RouteTemplatErrors } from './routes-templates.constants';

const getFindOneOptions = (spaceId: string, id: string) => ({
  where: { spaceId, id },
  relations: {
    stages: true,
    organization: true,
  },
});

@Injectable()
export class RoutesTemplatesService {
  constructor(
    @InjectRepository(RouteTemplateEntity)
    private readonly routesRepo: Repository<RouteTemplateEntity>,

    @InjectRepository(OrganizationEntity)
    private readonly organizationsRepo: Repository<OrganizationEntity>,

    private readonly spacesService: SpacesService,
  ) {}

  async findAll(spaceId: string) {
    await this.spacesService.checkIfExistsOrThrow(spaceId);

    return this.routesRepo.find({
      where: { spaceId },
      relations: { stages: true, organization: true },
      order: { stages: { order: 'ASC' } },
    });
  }

  async findById(spaceId: string, id: string, checkSpaceId = true, em?: EntityManager) {
    if (checkSpaceId) {
      await this.spacesService.checkIfExistsOrThrow(spaceId);
    }

    const options = getFindOneOptions(spaceId, id);

    const found = em
      ? await em.findOne(RouteTemplateEntity, options)
      : await this.routesRepo.findOne(options);

    if (!found) throw new NotFoundException();

    return found;
  }

  async create(spaceId: string, dto: CreateRouteTemplateDto) {
    await this.spacesService.checkIfExistsOrThrow(spaceId);
    if (dto.organizationId) {
      const isExists = await this.organizationsRepo.existsBy({ id: dto.organizationId, spaceId });
      if (!isExists) {
        throw new BadRequestException(RouteTemplatErrors.ORG_NOT_FOUND);
      }
    }

    const created = await this.routesRepo.save(this.routesRepo.create({ ...dto, spaceId }));
    return this.findById(spaceId, created.id);
  }

  async update(spaceId: string, id: string, dto: UpdateRouteTemplateDto) {
    return this.routesRepo.manager.transaction(async (em) => {
      await this.spacesService.checkIfExistsOrThrow(spaceId, em);

      if (dto.organizationId) {
        const isExists = await em.existsBy(OrganizationEntity, { id: dto.organizationId, spaceId });
        if (!isExists) {
          throw new BadRequestException(RouteTemplatErrors.ORG_NOT_FOUND);
        }
      }

      const route = await em.findOne(RouteTemplateEntity, {
        where: { spaceId, id },
        relations: {
          stages: true,
        },
      });
      if (!route) throw new NotFoundException();

      const { stages: dtoStages, ...routeDto } = dto;
      const dtoStagesIds = dtoStages.map((s) => s.id).filter(Boolean);
      const stagesIdsToDelete = route
        .stages!.filter((s) => !dtoStagesIds.includes(s.id))
        .map((s) => s.id);

      route.stages = dtoStages.map((s) => {
        const routeStage = route.stages!.find((rs) => rs.id === s.id);

        if (!routeStage) {
          return em.create(StageTemplateEntity, { ...s, id: undefined, routeId: route.id });
        } else {
          return em.merge(StageTemplateEntity, routeStage, { ...s, id: s.id! });
        }
      });

      const merged = em.merge(RouteTemplateEntity, route, routeDto);

      // обновляем роут
      if (stagesIdsToDelete.length) {
        await em.delete(StageTemplateEntity, stagesIdsToDelete);
      }

      await em.save(RouteTemplateEntity, merged);

      return this.findById(spaceId, id, false, em);
    });
  }

  async delete(spaceId: string, id: string) {
    const routeTemplate = await this.routesRepo.findOne({
      where: {
        spaceId,
        id,
      },
      relations: {
        documentsTypesAsDefault: true,
        applicationTypesAsDefault: true,
      },
    });
    if (!routeTemplate) throw new BadRequestException(RouteTemplatErrors.TEMPLATE_NOT_FOUND);
    if (routeTemplate.deletedAt) throw new BadRequestException(RouteTemplatErrors.TEMPLATE_DELETED);

    if (
      routeTemplate.documentsTypesAsDefault?.length ||
      routeTemplate.applicationTypesAsDefault?.length
    )
      throw new BadRequestException(RouteTemplatErrors.TEMPLATE_USED);

    const result = await this.routesRepo.softDelete(routeTemplate.id);
    if (!result.affected) throw new BadRequestException(RouteTemplatErrors.DELETE_ERROR);
  }
}

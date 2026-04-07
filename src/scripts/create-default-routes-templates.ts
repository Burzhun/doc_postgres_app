import { Logger } from '@nestjs/common';
import { readJSON } from 'fs-extra';
import { EntityManager } from 'typeorm';

import {
  RouteTemplateEntity,
  RouteType,
} from '../domains/routes-templates/entities/route-template.entity';
import {
  StageActionType,
  StageCompleteCondition,
  StageSigningType,
  StageTemplateEntity,
  StageType,
} from '../domains/routes-templates/entities/stage-template.entity';

type ConfigRouteStage = {
  order: number;
  type: StageType;
  completeCondition: null | StageCompleteCondition;
  responsibleEnabled: boolean;
  canDeleteBeforeStageCompleted: boolean;
  actionType: StageActionType;
  signingType: StageSigningType | null;
  placeholder: string | null;
  required: boolean;
  multipleSigners: boolean;
};

type ConfigRoute = {
  name: string;
  active: boolean;
  signingObjectType: RouteType;
  stages: ConfigRouteStage[];
};

export const createDefaultRoutesTemplates = async (spaceId: string, em: EntityManager) => {
  const config: ConfigRoute[] = await readJSON('defaults/routes_templates.json');

  const routesTemplatesEntities: RouteTemplateEntity[] = [];
  for (const route of config) {
    const routeExists = await em.existsBy(RouteTemplateEntity, { spaceId, name: route.name });
    if (routeExists) continue;

    const entity = em.create(RouteTemplateEntity, { ...route, spaceId });
    route.stages = route.stages.map((stage) => em.create(StageTemplateEntity, stage));
    routesTemplatesEntities.push(entity);
  }

  await em.save(routesTemplatesEntities);

  Logger.log(`Default routes templates successfully created for space with id "${spaceId}"`);
};

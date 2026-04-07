import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { OrganizationEntity } from '../organizations/entities/organization.entity';
import { SpaceEntity } from '../spaces/entities/space.entity';
import { SpacesModule } from '../spaces/spaces.module';

import { RouteTemplateEntity } from './entities/route-template.entity';
import { StageTemplateEntity } from './entities/stage-template.entity';
import { RoutesTemplatesController } from './routes-templates.controller';
import { RoutesTemplatesService } from './routes-templates.service';

@Module({
  imports: [
    SpacesModule,
    TypeOrmModule.forFeature([
      SpaceEntity,
      RouteTemplateEntity,
      StageTemplateEntity,
      OrganizationEntity,
    ]),
  ],
  providers: [RoutesTemplatesService],
  controllers: [RoutesTemplatesController],
})
export class RoutesTemplatesModule {}

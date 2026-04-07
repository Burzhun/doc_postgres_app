import { Body, Controller, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';

import { CreateRelatedEntitiesDto } from './dto/create-related-entities.dto';
import { RelatedEntityResponse } from './responses/relations.response';
import { RelationsService } from './relations.service';

@ApiTags('Связи')
@Controller({ path: 'spaces/:spaceId/relations' })
export class RelationsController {
  constructor(private relationsService: RelationsService) {}

  @ApiOperation({ summary: 'Добавление связей' })
  @ApiOkResponse({ type: RelatedEntityResponse, isArray: true })
  @Post()
  async setRelatedEntities(@Body() relation: CreateRelatedEntitiesDto) {
    const result = await this.relationsService.setRelatedEntities(relation);
    return plainToInstance(RelatedEntityResponse, result);
  }
}

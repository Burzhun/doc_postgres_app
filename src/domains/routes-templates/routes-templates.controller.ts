import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';

import { Permissions } from '../users/permissions/permissions.decorator';

import { CreateRouteTemplateDto } from './dto/create-route-template.dto';
import { UpdateRouteTemplateDto } from './dto/update-route-template.dto';
import { RouteTemplateResponse } from './responses/route-template.response';
import { RoutesTemplatesService } from './routes-templates.service';

@ApiTags('Шаблоны маршрутов')
@Controller({ path: '/spaces/:spaceId/routes-templates' })
@Permissions('hr.handbooks.routes-templates')
export class RoutesTemplatesController {
  constructor(private service: RoutesTemplatesService) {}

  @ApiOperation({ summary: 'Получение списка маршрутов' })
  @ApiOkResponse({ type: RouteTemplateResponse, isArray: true })
  @Get()
  async getAll(@Param('spaceId', ParseUUIDPipe) spaceId: string) {
    const result = await this.service.findAll(spaceId);
    return plainToInstance(RouteTemplateResponse, result);
  }

  @ApiOperation({ summary: 'Получение маршрута по id' })
  @ApiOkResponse({ type: RouteTemplateResponse })
  @Get(':id')
  async getById(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const result = await this.service.findById(spaceId, id);
    return plainToInstance(RouteTemplateResponse, result);
  }

  @ApiOperation({ summary: 'Создание маршрута' })
  @ApiOkResponse({ type: RouteTemplateResponse })
  @Post()
  async create(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: CreateRouteTemplateDto,
  ) {
    const result = await this.service.create(spaceId, dto);
    return plainToInstance(RouteTemplateResponse, result);
  }

  @ApiOperation({ summary: 'Обновление маршрута' })
  @ApiOkResponse({ type: RouteTemplateResponse })
  @Patch(':id')
  async update(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRouteTemplateDto,
  ) {
    const result = await this.service.update(spaceId, id, dto);
    return plainToInstance(RouteTemplateResponse, result);
  }

  @ApiOperation({ summary: 'Удаление шаблона маршрута' })
  @Delete(':id')
  async delete(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.service.delete(spaceId, id);
    return;
  }
}

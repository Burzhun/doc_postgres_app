import { Body, Controller, Delete, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';

import { CreateRouteStageDto } from './dto/create-route-stage.dto';
import { UpdateRouteStageDto } from './dto/update-route-stage.dto';
import { RouteResponse } from './responses/route.response';
import { RoutesService } from './routes.service';

@ApiTags('Маршруты')
@Controller({ path: '/spaces/:spaceId/routes' })
export class RoutesController {
  constructor(private service: RoutesService) {}

  @ApiOperation({ summary: 'Завершение маршрута' })
  @Post(':routeId/complete')
  async complete(@Param('routeId', ParseUUIDPipe) routeId: string) {
    await this.service.completeRoute(routeId);
  }

  @ApiOperation({ summary: 'Добавление этапа маршрута' })
  @ApiOkResponse({ type: RouteResponse })
  @Post(':routeId')
  async create(@Param('routeId', ParseUUIDPipe) routeId: string, @Body() dto: CreateRouteStageDto) {
    const result = await this.service.addRouteStage(routeId, dto);
    return plainToInstance(RouteResponse, result);
  }

  @ApiOperation({ summary: 'Редактирование этапа маршрута' })
  @ApiOkResponse({ type: RouteResponse })
  @Patch(':routeId/:stageId')
  async update(
    @Param('routeId', ParseUUIDPipe) routeId: string,
    @Param('stageId', ParseUUIDPipe) stageId: string,
    @Body() dto: UpdateRouteStageDto,
  ) {
    const result = await this.service.updateRouteStage(routeId, stageId, dto);
    return plainToInstance(RouteResponse, result);
  }

  @ApiOperation({ summary: 'Удаление этапа маршрута' })
  @ApiOkResponse({ type: RouteResponse })
  @Delete(':routeId/:stageId')
  async delete(
    @Param('routeId', ParseUUIDPipe) routeId: string,
    @Param('stageId', ParseUUIDPipe) stageId: string,
  ) {
    const result = await this.service.deleteRouteStage(routeId, stageId);
    return plainToInstance(RouteResponse, result);
  }
}

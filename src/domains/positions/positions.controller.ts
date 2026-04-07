import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToClass } from 'class-transformer';

import { Permissions } from '../users/permissions/permissions.decorator';

import { CreatePositionDto } from './dto/create-position.dto';
import { UpdatePositionDto } from './dto/update-position.dto';
import { PositionResponse } from './responses/position.response';
import { PositionsListResponse } from './responses/positions-list.response';
import { PositionsService } from './positions.service';

@ApiTags('Должности')
@Controller({ path: 'spaces/:spaceId/positions' })
export class PositionsController {
  constructor(private service: PositionsService) {}

  @ApiOperation({ summary: 'Получение списка должностей' })
  @ApiOkResponse({ type: PositionsListResponse })
  @Get()
  async findAll(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Query('name') name: string | undefined,
    @Query('limit', new ParseIntPipe({ optional: true })) limit: number | undefined,
    @Query('offset', new ParseIntPipe({ optional: true })) offset: number | undefined,
  ) {
    const result = await this.service.findAll({
      spaceId,
      limit: limit,
      offset: offset,
      name,
    });

    return plainToClass(PositionsListResponse, result);
  }

  @ApiOperation({ summary: 'Создание должности' })
  @ApiOkResponse({ type: PositionResponse })
  @Post()
  @Permissions('hr.handbooks.positions')
  async create(@Param('spaceId', ParseUUIDPipe) spaceId: string, @Body() dto: CreatePositionDto) {
    const result = await this.service.create(spaceId, dto);

    return plainToClass(PositionResponse, result);
  }

  @ApiOperation({ summary: 'Обновление должности' })
  @ApiOkResponse({ type: PositionResponse })
  @Patch(':id')
  @Permissions('hr.handbooks.positions')
  async update(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePositionDto,
  ) {
    const result = await this.service.update(id, spaceId, dto);

    return plainToClass(PositionResponse, result);
  }
}

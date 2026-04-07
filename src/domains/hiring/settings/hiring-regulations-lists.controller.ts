import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToClass } from 'class-transformer';

import { Permissions } from '../../users/permissions/permissions.decorator';

import { HiringRegulationsListDto } from './dto/hiring-regulations-list.dto';
import { HiringRegulationsListResponse } from './responses/hiring-regulations-lists.response';
import { HiringRegulationsListService } from './hiring-regulations-lists.service';

@ApiTags('Списки ЛНА')
@Controller({ path: '/spaces/:spaceId/hiring/regulations-lists' })
export class HiringRegulationsListController {
  constructor(private service: HiringRegulationsListService) {}

  @ApiOperation({ summary: 'Получение списка всех списков ЛНА' })
  @ApiOkResponse({ type: HiringRegulationsListResponse, isArray: true })
  @Get()
  async getAll(@Param('spaceId', ParseUUIDPipe) spaceId: string) {
    const result = await this.service.findAll(spaceId);

    return plainToClass(HiringRegulationsListResponse, result);
  }

  @ApiOperation({ summary: 'Создание списка ЛНА' })
  @ApiOkResponse({ type: HiringRegulationsListResponse })
  @Permissions('hr.settings.hiring')
  @Post()
  async create(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: HiringRegulationsListDto,
  ) {
    const result = await this.service.create(spaceId, dto);

    return plainToClass(HiringRegulationsListResponse, result);
  }

  @ApiOperation({ summary: 'Обновление списка ЛНА' })
  @ApiOkResponse({ type: HiringRegulationsListResponse })
  @Permissions('hr.settings.hiring')
  @Put(':id')
  async update(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: HiringRegulationsListDto,
  ) {
    const result = await this.service.update(id, dto);

    return plainToClass(HiringRegulationsListResponse, result);
  }

  @ApiOperation({ summary: 'Удаление списка ЛНА' })
  @HttpCode(204)
  @Permissions('hr.settings.hiring')
  @Delete(':id')
  async delete(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.service.delete(id);
    return;
  }
}

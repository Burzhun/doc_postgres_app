import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseBoolPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';

import { TemplaterService } from '../../templater/templater.service';
import { Permissions } from '../users/permissions/permissions.decorator';

import { CreateApplicationTypeDto } from './dto/create-application-type.dto';
import { UpdateApplicationTypeDto } from './dto/update-application-type.dto';
import { ApplicationTypeResponse } from './responses/application-type.response';
import { ApplicationTypeListItemResponse } from './responses/application-type-list-item.response';
import { ApplicationsTypesService } from './applications-types.service';

@ApiTags('Виды заявлений')
@Controller({ path: 'spaces/:spaceId/applications-types' })
export class ApplicationsTypesController {
  constructor(
    private readonly applicationsTypesService: ApplicationsTypesService,
    private readonly templaterService: TemplaterService,
  ) {}

  @ApiOperation({ summary: 'Создание типа заявления' })
  @ApiOkResponse({ type: ApplicationTypeListItemResponse })
  @Post()
  @Permissions('hr.handbooks.applications-types')
  async create(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: CreateApplicationTypeDto,
  ) {
    const result = await this.applicationsTypesService.create(spaceId, dto);
    return plainToInstance(ApplicationTypeResponse, result);
  }

  @ApiOperation({ summary: 'Обновление типа заявления' })
  @ApiOkResponse({ type: ApplicationTypeListItemResponse })
  @Patch(':id')
  @Permissions('hr.handbooks.applications-types')
  async update(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateApplicationTypeDto,
  ) {
    const result = await this.applicationsTypesService.update(spaceId, id, dto);
    return plainToInstance(ApplicationTypeResponse, result);
  }

  @ApiOperation({ summary: 'Получение типа заявления по id' })
  @ApiOkResponse({ type: ApplicationTypeResponse })
  @Get(':id')
  async getById(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const result = await this.applicationsTypesService.findById(spaceId, id);
    if (!result) throw new NotFoundException();
    return plainToInstance(ApplicationTypeResponse, result);
  }

  @ApiOperation({ summary: 'Получение списка типов заявлений' })
  @ApiOkResponse({ type: ApplicationTypeListItemResponse, isArray: true })
  @Get()
  async getAll(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Query('withFields', new ParseBoolPipe({ optional: true })) withFields: boolean = false,
  ) {
    const result = await this.applicationsTypesService.findAll(spaceId, withFields);
    return plainToInstance(ApplicationTypeListItemResponse, result);
  }

  @ApiOperation({ summary: 'Удаление типа заявления' })
  @Delete(':id')
  @Permissions('hr.handbooks.applications-types')
  async delete(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.applicationsTypesService.delete(spaceId, id);
    return;
  }
}

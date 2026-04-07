import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToClass, plainToInstance } from 'class-transformer';

import { Permissions } from '../users/permissions/permissions.decorator';

import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { OrganizationResponse, SignersListItemResponse } from './responses/organization.response';
import { OrganizationsListResponse } from './responses/organizations-list.response';
import { OrganizationsService } from './organizations.service';

@ApiTags('Организации')
@Controller({ path: 'spaces/:spaceId/organizations' })
export class OrganizationsController {
  constructor(private service: OrganizationsService) {}

  @ApiOperation({ summary: 'Получение списка организаций' })
  @ApiOkResponse({ type: OrganizationsListResponse })
  @Get()
  async findAll(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Query('name') name?: string,
    @Query('inn') inn?: string,
    @Query('kpp') kpp?: string,
    @Query('ogrn') ogrn?: string,
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number | undefined,
    @Query('offset', new ParseIntPipe({ optional: true })) offset?: number | undefined,
  ) {
    const result = await this.service.findAll({
      spaceId,
      limit,
      offset,
      name,
      inn,
      kpp,
      ogrn,
    });
    return plainToClass(OrganizationsListResponse, result);
  }

  @ApiOperation({ summary: 'Получение организации по id' })
  @ApiOkResponse({ type: OrganizationResponse })
  @Get(':id')
  async findById(
    @Param('spaceId', ParseUUIDPipe) _: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const result = await this.service.findById(id);
    if (!result) throw new NotFoundException('Организация не найдена');
    return plainToInstance(OrganizationResponse, result);
  }

  @ApiOperation({ summary: 'Получение списка дочерних организаций' })
  @ApiOkResponse({ type: OrganizationsListResponse, isArray: true })
  @Get(':id/children')
  async getChildOrganizations(@Param('id', ParseUUIDPipe) id: string) {
    const result = await this.service.getChildOrganizations(id);
    return plainToInstance(OrganizationsListResponse, result);
  }

  @ApiOperation({ summary: 'Получение списка подписантов по организации' })
  @ApiOkResponse({ type: SignersListItemResponse, isArray: true })
  @Get(':id/signers')
  async getSignersList(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const result = await this.service.getSignersList(spaceId, id);
    return plainToInstance(SignersListItemResponse, result);
  }

  @ApiOperation({ summary: 'Создание новой организации' })
  @ApiOkResponse({ type: OrganizationResponse })
  @Post()
  @Permissions('hr.handbooks.organizations')
  async create(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: CreateOrganizationDto,
  ) {
    const result = await this.service.create({ ...dto, spaceId });
    return plainToClass(OrganizationResponse, result);
  }

  @ApiOperation({ summary: 'Редактирование организации' })
  @ApiOkResponse({ type: OrganizationResponse })
  @Patch(':id')
  @Permissions('hr.handbooks.organizations')
  async update(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateOrganizationDto,
  ) {
    const result = await this.service.update(id, { ...dto, spaceId });
    return plainToClass(OrganizationResponse, result);
  }
}

import {
  Body,
  Controller,
  Get,
  Param,
  ParseBoolPipe,
  ParseIntPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToClass } from 'class-transformer';

import { Permissions } from '../users/permissions/permissions.decorator';

import { CreateDepartmentDto } from './dto/create-department.dto';
import { UpdateDepartmentDto } from './dto/update-department.dto';
import { DepartmentResponse } from './responses/department.response';
import { DepartmentsListResponse } from './responses/departments-list.response';
import { DepartmentsService } from './departments.service';

@ApiTags('Отделы')
@Controller({ path: 'spaces/:spaceId/departments' })
export class DepartmentsController {
  constructor(private service: DepartmentsService) {}

  @ApiOperation({ summary: 'Получение списка отделов' })
  @ApiOkResponse({ type: DepartmentsListResponse })
  @Get()
  async findAll(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Query('name') name?: string,
    @Query('closed', new ParseBoolPipe({ optional: true })) closed?: boolean | undefined,
    @Query('organizationId', new ParseUUIDPipe({ optional: true })) organizationId?: string,
    @Query('parentId', new ParseUUIDPipe({ optional: true })) parentId?: string | undefined,
    @Query('managerId', new ParseUUIDPipe({ optional: true })) managerId?: string | undefined,
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number | undefined,
    @Query('offset', new ParseIntPipe({ optional: true })) offset?: number | undefined,
  ) {
    const result = await this.service.findAll({
      limit,
      offset,
      closed,
      organizationId,
      parentId,
      spaceId,
      managerId,
      name,
      relations: {
        organization: true,
        manager: true,
      },
    });

    return plainToClass(DepartmentsListResponse, result);
  }

  @ApiOperation({ summary: 'Создание отдела' })
  @Post()
  @Permissions('hr.handbooks.departments')
  async create(@Param('spaceId', ParseUUIDPipe) spaceId: string, @Body() dto: CreateDepartmentDto) {
    const result = await this.service.create(spaceId, dto);

    return plainToClass(DepartmentResponse, result);
  }

  @ApiOperation({ summary: 'Обновление отдела' })
  @ApiOkResponse({ type: DepartmentResponse })
  @Patch(':id')
  @Permissions('hr.handbooks.departments')
  async update(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDepartmentDto,
  ) {
    const result = await this.service.update(id, spaceId, dto);

    return plainToClass(DepartmentResponse, result);
  }
}

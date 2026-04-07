import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseEnumPipe,
  ParseIntPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToClass } from 'class-transformer';

import { User } from '../../shared/decorators/user.decorator';
import { UserEntity } from '../users/entities/user.entity';
import { Permissions } from '../users/permissions/permissions.decorator';

import { CreateAbsenceDto } from './dto/create-absence.dto';
import { UpdateAbsenceDto } from './dto/update-absence.dto';
import { AbsenceResponse } from './responses/absence.response';
import { AbsencesListResponse } from './responses/absences-list.response';
import { AbsenceType } from './absences.constants';
import { AbsencesService } from './absences.service';

@ApiTags('Отсутствия')
@Controller({ path: 'spaces/:spaceId/absences' })
export class AbsencesController {
  constructor(private service: AbsencesService) {}

  @ApiOperation({ summary: 'Получение графика отсутствий' })
  @ApiOkResponse({ type: AbsencesListResponse })
  @Get()
  async findAll(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Query('employeeId', new ParseUUIDPipe({ optional: true })) employeeId?: string,
    @Query('departmentId', new ParseUUIDPipe({ optional: true })) departmentId?: string,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
    @Query('type', new ParseEnumPipe(AbsenceType, { optional: true })) type?: AbsenceType,
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
    @Query('offset', new ParseIntPipe({ optional: true })) offset?: number,
  ) {
    const result = await this.service.findAll({
      spaceId,
      employeeId,
      departmentId,
      dateFrom,
      dateTo,
      type,
      limit,
      offset,
    });

    return plainToClass(AbsencesListResponse, result);
  }

  @ApiOperation({ summary: 'Создание записи отсутствия' })
  @ApiOkResponse({ type: AbsenceResponse })
  @Permissions('hr.absences.work')
  @Post()
  async create(
    @User() user: UserEntity,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: CreateAbsenceDto,
  ) {
    const result = await this.service.create(spaceId, dto, user);

    return plainToClass(AbsenceResponse, result);
  }

  @ApiOperation({ summary: 'Редактирование записи отсутствия' })
  @ApiOkResponse({ type: AbsenceResponse })
  @Permissions('hr.absences.work')
  @Patch(':id')
  async update(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAbsenceDto,
  ) {
    const result = await this.service.update(id, spaceId, dto);

    return plainToClass(AbsenceResponse, result);
  }

  @ApiOperation({ summary: 'Удаление записи отсутствия' })
  @ApiOkResponse({ type: AbsenceResponse })
  @Permissions('hr.absences.work')
  @Delete(':id')
  async delete(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.service.delete(id, spaceId);
  }
}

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

import { Permissions } from '../users/permissions/permissions.decorator';

import { CreateStatementTypeDto } from './dto/create-statement-type.dto';
import { UpdateStatementTypeDto } from './dto/update-statement-type.dto';
import { StatementTypeResponse } from './responses/statement-type.response';
import { StatementTypeListItemResponse } from './responses/statement-type-list-item.response';
import { StatementsTypesService } from './statements-types.service';

@ApiTags('Виды справок')
@Controller({ path: 'spaces/:spaceId/statements-types' })
export class StatementsTypesController {
  constructor(private readonly statementsTypesService: StatementsTypesService) {}

  @ApiOperation({ summary: 'Создание вида справки' })
  @ApiOkResponse({ type: StatementTypeResponse })
  @Post()
  @Permissions('hr.handbooks.statements-types')
  async create(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: CreateStatementTypeDto,
  ) {
    const result = await this.statementsTypesService.create(spaceId, dto);
    return plainToInstance(StatementTypeResponse, result);
  }

  @ApiOperation({ summary: 'Редактирование вида справки по id' })
  @ApiOkResponse({ type: StatementTypeResponse })
  @Patch(':id')
  @Permissions('hr.handbooks.statements-types')
  async update(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateStatementTypeDto,
  ) {
    const result = await this.statementsTypesService.update(spaceId, id, dto);
    return plainToInstance(StatementTypeResponse, result);
  }

  @ApiOperation({ summary: 'Удаление вида справки по id' })
  @Delete(':id')
  @Permissions('hr.handbooks.statements-types')
  async delete(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.statementsTypesService.delete(spaceId, id);
  }

  @ApiOperation({ summary: 'Получение вида справки по id' })
  @ApiOkResponse({ type: StatementTypeResponse })
  @Get(':id')
  async getById(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const result = await this.statementsTypesService.findById(spaceId, id);
    if (!result) throw new NotFoundException();
    return plainToInstance(StatementTypeResponse, result);
  }

  @ApiOperation({ summary: 'Получение списка видов справок' })
  @ApiOkResponse({ type: StatementTypeListItemResponse, isArray: true })
  @Get()
  async getAll(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Query('withFields', new ParseBoolPipe({ optional: true })) withFields: boolean = false,
  ) {
    const result = await this.statementsTypesService.findAll(spaceId, withFields);
    return plainToInstance(StatementTypeListItemResponse, result);
  }
}

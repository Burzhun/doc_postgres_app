import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';

import { Permissions } from '../users/permissions/permissions.decorator';

import { CreateStatementResponsibleDto } from './dto/create-statement-responsible.dto';
import { StatementResponsibleResponse } from './responses/statement-responsible.response';
import { StatementsResponsibleListResponse } from './responses/statements-responsible-list.response';
import { StatementsResponsibleService } from './statements-responsible.service';

@ApiTags('Ответственные за справки')
@Controller({ path: 'spaces/:spaceId/statements-responsible' })
@Permissions('hr.handbooks.statements-responsible')
export class StatementsResponsibleController {
  constructor(private readonly statementsResponsibleService: StatementsResponsibleService) {}

  @ApiOperation({ summary: 'Создание ответственного за справки' })
  @ApiOkResponse({ type: StatementResponsibleResponse })
  @Post()
  async create(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: CreateStatementResponsibleDto,
  ) {
    const result = await this.statementsResponsibleService.create(spaceId, dto);
    return plainToInstance(StatementResponsibleResponse, result);
  }

  @ApiOperation({ summary: 'Удаление ответственного за справки' })
  @HttpCode(HttpStatus.OK)
  @Delete()
  async delete(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Query('organizationId', new ParseUUIDPipe({ optional: true })) organizationId: string,
    @Query('personId', new ParseUUIDPipe({ optional: true })) personId: string,
  ) {
    await this.statementsResponsibleService.delete(spaceId, organizationId, personId);
  }

  @ApiOperation({ summary: 'Получение списка ответственных за справки' })
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: StatementsResponsibleListResponse })
  @Get()
  async getList(@Param('spaceId', ParseUUIDPipe) spaceId: string) {
    const result = await this.statementsResponsibleService.getList(spaceId);
    return plainToInstance(StatementsResponsibleListResponse, result);
  }
}

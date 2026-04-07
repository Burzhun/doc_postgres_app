import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';
import { User } from 'src/shared/decorators/user.decorator';

import { SignQesDto } from '../signatures/dto/sign-qes.dto';
import { UserEntity } from '../users/entities/user.entity';
import { Permissions } from '../users/permissions/permissions.decorator';

import { CreateSignedStatementDto } from './dto/create-signed-statement.dto';
import { CreateStatementAnswerDto } from './dto/create-statement-answer.dto';
import { CreateStatementFileDto } from './dto/create-statement-file.dto';
import { GetPersonStatementsDto } from './dto/get-person-statements.dto';
import { RejectStatementsDto } from './dto/reject-statement.dto';
import { StatementResponse } from './responses/statement.response';
import { StatementFileResponse } from './responses/statement-file.response';
import {
  StatementsRegistryHrResponse,
  StatementsRegistryResponse,
} from './responses/statement-list-item.response';
import { StatementsService } from './statements.service';

@ApiTags('Справки')
@Controller({ path: 'spaces/:spaceId/statements' })
export class StatementsController {
  constructor(private readonly statementsService: StatementsService) {}

  @ApiOperation({ summary: 'Создание файла справки' })
  @ApiOkResponse({ type: StatementFileResponse })
  @HttpCode(HttpStatus.OK)
  @Post('generate-file')
  async generateStatementFile(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: CreateStatementFileDto,
  ) {
    const result = await this.statementsService.generateStatementFile(spaceId, dto);
    return plainToInstance(StatementFileResponse, result);
  }

  @ApiOperation({ summary: 'Создание подписанной справки' })
  @ApiOkResponse({ type: StatementResponse })
  @Post('create-signed')
  @Permissions('statements')
  async createSignedStatement(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: CreateSignedStatementDto,
  ) {
    const result = await this.statementsService.createSignedStatement(spaceId, dto);
    return plainToInstance(StatementResponse, result);
  }

  @ApiOperation({ summary: 'Получение вида справки по id' })
  @ApiOkResponse({ type: StatementResponse })
  @Get(':id')
  async getById(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const result = await this.statementsService.findById(spaceId, id);
    if (!result) throw new NotFoundException();
    return plainToInstance(StatementResponse, result);
  }

  @ApiOperation({ summary: 'Получение списка по сотруднику' })
  @ApiOkResponse({ type: StatementsRegistryResponse })
  @HttpCode(HttpStatus.OK)
  @Post('employee-registry')
  async getEmployeeRegistry(
    @User('personId') personId: string,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() params: GetPersonStatementsDto,
  ) {
    const result = await this.statementsService.getEmployeeRegistry(spaceId, personId, params);
    return plainToInstance(StatementsRegistryResponse, result);
  }

  @ApiOperation({ summary: 'Получение списка для кадровика' })
  @ApiOkResponse({ type: StatementsRegistryHrResponse })
  @HttpCode(HttpStatus.OK)
  @Post('hr-registry')
  async getHrRegistry(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() params: GetPersonStatementsDto,
  ) {
    const result = await this.statementsService.getHrRegistry(spaceId, params);
    return plainToInstance(StatementsRegistryHrResponse, result);
  }

  @ApiOperation({ summary: 'Назначение ответственного по id' })
  @ApiOkResponse({ type: StatementResponse })
  @HttpCode(HttpStatus.OK)
  @Post(':id/take-to-work')
  async setResponsible(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @User('personId') personId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const result = await this.statementsService.setResponsible(spaceId, id, personId);
    return plainToInstance(StatementResponse, result);
  }

  @ApiOperation({ summary: 'Загрузка файла ответа' })
  @ApiOkResponse({ type: StatementResponse })
  @HttpCode(HttpStatus.OK)
  @Post(':id/attach-answer')
  async loadAnswer(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateStatementAnswerDto,
  ) {
    const result = await this.statementsService.loadAnswer(spaceId, id, dto);
    return plainToInstance(StatementResponse, result);
  }

  @ApiOperation({ summary: 'Подписание ответа УКЭП' })
  @ApiOkResponse({ type: StatementResponse })
  @HttpCode(HttpStatus.OK)
  @Post(':id/sign/qes')
  async signQes(
    @User() user: UserEntity,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SignQesDto,
  ) {
    const result = await this.statementsService.signQes(spaceId, id, user, dto);
    return plainToInstance(StatementResponse, result);
  }

  @ApiOperation({ summary: 'Отказ' })
  @ApiOkResponse({ type: StatementResponse })
  @HttpCode(HttpStatus.OK)
  @Post(':id/reject')
  async reject(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectStatementsDto,
  ) {
    const result = await this.statementsService.rejectStatement(spaceId, id, dto);
    return plainToInstance(StatementResponse, result);
  }

  @ApiOperation({ summary: 'Удаление справки' })
  @Delete(':id')
  @Permissions('statements')
  async delete(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const result = await this.statementsService.delete(spaceId, id);
    if (!result) throw new NotFoundException('Справка не найдена"');
  }
}

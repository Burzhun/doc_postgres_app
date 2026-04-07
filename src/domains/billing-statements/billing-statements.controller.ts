import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';

import { Permissions } from '../users/permissions/permissions.decorator';

import { BillingStatementDto } from './dto/billing-statement.dto';
import { BillingEmployeeResponseItem } from './responses/billing-statements.response';
import { BillingStatementService } from './billing-statements.service';

@ApiTags('Расчетные листы')
@Controller({ path: 'spaces/:spaceId/billing-statements' })
export class BillingStatementsController {
  constructor(private service: BillingStatementService) {}

  @ApiOperation({ summary: 'Получение расчетных листов' })
  @ApiOkResponse({ type: BillingEmployeeResponseItem, isArray: true })
  @Get()
  async getBillingStatements(@Query('personId') personId: string, @Query('year') year: number) {
    const response = await this.service.getBillingStatements(personId, year);
    return plainToInstance(BillingEmployeeResponseItem, response);
  }

  @ApiOperation({ summary: 'Создание/обновление расчетных листов списком' })
  @ApiBody({ type: BillingStatementDto, isArray: true })
  @Post()
  @Permissions('hr.employees.billing-statements')
  async createBillingStatements(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() items: BillingStatementDto[],
  ) {
    await this.service.create(spaceId, items);
  }

  @ApiOperation({ summary: 'Удаление расчетного листа' })
  @Delete()
  async delete(@Param('spaceId', ParseUUIDPipe) spaceId: string, @Body() dto: BillingStatementDto) {
    await this.service.delete(spaceId, dto);
  }
}

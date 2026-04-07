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
  Res,
  SerializeOptions,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToClass, plainToInstance } from 'class-transformer';
import { Response } from 'express';
import { mimeTypes } from 'src/shared/lib/files';

import { User } from '../../shared/decorators/user.decorator';
import { UserEntity } from '../users/entities/user.entity';
import { Permissions } from '../users/permissions/permissions.decorator';
import { UserRole } from '../users/users.constants';

import { CreatePersonAsEmployeeDto } from './dto/create-person-as-employee.dto';
import { EmployeeStatus, GetEmployeesListParamsDto } from './dto/get-employees-list-params.dto';
import { InviteEmployeesDto } from './dto/invite-employees.dto';
import { MakeNqesDocumentDto } from './dto/make-nqes.dto';
import { SetDismissedDateDto } from './dto/set-dismissed-date.dto';
import { ColleaguesListResponse } from './responses/colleagues-list.response';
import { EmployeeCardResponse } from './responses/employee-card.response';
import { EmployeesListResponse } from './responses/employees-list.response';
import { EmployeesService } from './employees.service';

@ApiTags('Сотрудники')
@Controller({ path: 'spaces/:spaceId/employees' })
export class EmployeesController {
  constructor(private service: EmployeesService) {}

  @ApiOperation({ summary: 'Получение списка сотрудников' })
  @ApiOkResponse({ type: EmployeesListResponse })
  @Get()
  async findAll(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Query('limit', new ParseIntPipe({ optional: true })) limit: number | undefined,
    @Query('offset', new ParseIntPipe({ optional: true })) offset: number | undefined,
    @Query('personId', new ParseUUIDPipe({ optional: true })) personId: string | undefined,
    @Query('departmentId', new ParseUUIDPipe({ optional: true })) departmentId: string | undefined,
    @Query('organizationId', new ParseUUIDPipe({ optional: true }))
    organizationId: string | undefined,
    @Query('positionId', new ParseUUIDPipe({ optional: true })) positionId: string | undefined,
    @Query('status') status: EmployeeStatus.DISMISSED | EmployeeStatus.ACTIVE | undefined,
    @Query('userExists', new ParseBoolPipe({ optional: true })) userExists: boolean | undefined,
    @Query('hasCertificates', new ParseBoolPipe({ optional: true }))
    hasCertificates: boolean | undefined,
    @Query('documentNumber')
    documentNumber: string | undefined,
    @Query('name') name: string | undefined,
    @Query('userRole')
    userRole: UserRole.MANAGER | UserRole.ADMIN | UserRole.EMPLOYEE | UserRole.HR | undefined,
  ) {
    const result = await this.service.findAll(spaceId, {
      limit,
      offset,
      personId,
      organizationId,
      departmentId,
      positionId,
      status,
      hasCertificates,
      documentNumber,
      userExists,
      name,
      userRole,
    });
    return plainToClass(EmployeesListResponse, result);
  }

  @SerializeOptions({ strategy: 'exposeAll' })
  @ApiOperation({ summary: 'Создание физ. лица и сотрудника на него' })
  @Post()
  @Permissions('hr.employees.add')
  async create(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: CreatePersonAsEmployeeDto,
  ) {
    await this.service.createPersonWithEmployees(spaceId, dto);
    return { result: true };
  }

  @SerializeOptions({ strategy: 'exposeAll' })
  @ApiOperation({ summary: 'Приглашение сотрудников в систему' })
  @Post('invite')
  @Permissions('hr.employees.add')
  async invite(@Param('spaceId', ParseUUIDPipe) spaceId: string, @Body() dto: InviteEmployeesDto) {
    await this.service.sendInvitations(spaceId, dto);
    return { result: true };
  }

  @ApiOperation({ summary: 'Получение данных по сотруднику' })
  @ApiOkResponse({ type: EmployeeCardResponse })
  @Get(':personId')
  async findByPersonId(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('personId', ParseUUIDPipe) personId: string,
  ) {
    const result = await this.service.findByPersonId(spaceId, personId);
    return plainToClass(EmployeeCardResponse, result);
  }

  @ApiOperation({ summary: 'Установка даты увольнения сотрудника' })
  @ApiOkResponse({ type: EmployeeCardResponse })
  @Patch(':employeeId/dismiss')
  @Permissions('hr.employees.dismiss')
  async setDismissedDate(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('employeeId', ParseUUIDPipe) employeeId: string,
    @Body() dto: SetDismissedDateDto,
  ) {
    const result = await this.service.setDismissedDate(employeeId, spaceId, dto.dismissedDate);
    return plainToClass(EmployeeCardResponse, result);
  }

  @ApiOperation({ summary: 'Получение списка коллег пользователя' })
  @ApiOkResponse({ type: ColleaguesListResponse })
  @Post('colleagues')
  @Permissions('colleagues')
  async findColleagues(@User() user: UserEntity, @Body() dto: GetEmployeesListParamsDto) {
    const result = await this.service.findColleagues(user, dto);
    return plainToInstance(ColleaguesListResponse, result);
  }

  @ApiOperation({ summary: 'Формирование документа для выпуска УНЭП' })
  @Post('make-nqes-issue-application')
  async makeNqesDocument(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: MakeNqesDocumentDto,
    @Res() res: Response,
  ) {
    const { data, fileName } = await this.service.makeNqesIssueApplication(spaceId, dto);

    res.set({
      'Content-Type': mimeTypes.docx,
      'Content-Disposition': `attachment; filename="${encodeURIComponent(fileName)}"`,
      'Content-Length': data.length,
    });
    res.send(data);
  }
}

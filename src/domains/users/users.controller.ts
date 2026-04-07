import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseBoolPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  SerializeOptions,
} from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { plainToClass, plainToInstance } from 'class-transformer';

import { LoginDto } from '../../auth/dto/login-dto';
import { Public } from '../../shared/decorators/public.decorator';
import { User } from '../../shared/decorators/user.decorator';
import { EmployeeCardResponse } from '../employees/responses/employee-card.response';
import { Permissions } from '../users/permissions/permissions.decorator';

import { CreateAccountDto } from './dto/create-account.dto';
import { ResetPasswordDto } from './dto/reset-password-dto';
import { SendResetDto } from './dto/send-reset-dto';
import { SetUserPermissionsDto } from './dto/set-persmissions.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserEntity } from './entities/user.entity';
import { UserResponse } from './responses/current-user.response';
import { LoginExistsResponse } from './responses/login-exists.response';
import { TokenActiveResponse } from './responses/token.response';
import { UsersListItem } from './responses/users-list.response';
import { UsersService } from './users.service';

@ApiTags('Пользователи')
@Controller('users')
export class UsersController {
  constructor(private service: UsersService) {}

  @ApiOperation({ summary: 'Получение текущего авторизованного пользователя' })
  @ApiOkResponse({ type: UserResponse })
  @Get('current')
  async getCurrent(@User('login') login: string) {
    const userData = await this.service.getCurrentUser(login);
    return plainToInstance(UserResponse, userData);
  }

  @SerializeOptions({ strategy: 'exposeAll' })
  @ApiOperation({ summary: 'Обновление пользователя' })
  @Patch('by-space/:spaceId/:id')
  async update(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserDto,
  ) {
    await this.service.update(spaceId, id, dto);
    return { result: true };
  }

  @ApiOperation({ summary: 'Получение списка пользователей' })
  @ApiOkResponse({ type: UsersListItem, isArray: true })
  @ApiQuery({
    name: 'includeCandidates',
    required: false,
    type: Boolean,
    description: 'Включить кандидатов в список',
  })
  @Get('by-space/:spaceId')
  async findBySpaceId(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Query('includeCandidates', new ParseBoolPipe({ optional: true })) includeCandidates?: boolean,
  ) {
    const result = await this.service.findBySpaceId(spaceId, includeCandidates);
    return plainToInstance(UsersListItem, result);
  }

  @ApiOperation({ summary: 'Получение списка кадровиков' })
  @ApiOkResponse({ type: UsersListItem, isArray: true })
  @Get('by-space/:spaceId/hr')
  async findHRBySpaceId(@Param('spaceId', ParseUUIDPipe) spaceId: string) {
    const result = await this.service.findHRBySpaceId(spaceId);
    return plainToInstance(UsersListItem, result);
  }

  @ApiOperation({ summary: 'Получение списка руководителей' })
  @ApiOkResponse({ type: UsersListItem, isArray: true })
  @Get('by-space/:spaceId/managers')
  async findManagersBySpaceId(@Param('spaceId', ParseUUIDPipe) spaceId: string) {
    const result = await this.service.findManagersBySpaceId(spaceId);
    return plainToInstance(UsersListItem, result);
  }

  @Public()
  @SerializeOptions({ strategy: 'exposeAll' })
  @ApiOperation({ summary: 'Создание аккаунта сотрудником (по приглашению)' })
  @Post('/by-space/:spaceId/create')
  async create(
    @Req() req: any,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() dto: CreateAccountDto,
  ) {
    const user = await this.service.createAccount(spaceId, dto);
    await new Promise<void>((resolve, reject) => {
      req.logIn(user, (err: any) => (err ? reject(err) : resolve()));
    });
    return { result: true };
  }

  @Public()
  @SerializeOptions({ strategy: 'exposeAll' })
  @ApiOperation({ summary: 'Создание аккаунта сотрудником (в процессе трудоустройства)' })
  @HttpCode(200)
  @Post('/hiring/register/:invitationId')
  async registerHiringCandidate(
    @Req() req: any,
    @Param('invitationId', ParseUUIDPipe) invitationId: string,
    @Body() { login, password }: LoginDto,
  ) {
    const user = await this.service.registerHiringCandidate(invitationId, login, password);
    await new Promise<void>((resolve, reject) => {
      req.logIn(user, (err: any) => (err ? reject(err) : resolve()));
    });
    return { result: true };
  }

  @Public()
  @SerializeOptions({ strategy: 'exposeAll' })
  @ApiOperation({ summary: 'Проверка уникальности логина' })
  @ApiOkResponse({ type: LoginExistsResponse })
  @Get('/by-space/:spaceId/exists/:login')
  async loginExists(
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('login') login: string,
  ) {
    const result = await this.service.checkLoginExists(spaceId, login);
    return plainToInstance(LoginExistsResponse, result);
  }

  @Post('send-reset')
  @ApiOperation({ summary: 'Отправка письма для восстановления пароля' })
  @ApiBody({ type: SendResetDto })
  @Public()
  async sendResetEmail(@Body() dto: SendResetDto) {
    await this.service.sendPasswordResetLink(dto.login);
    return { result: true };
  }

  @Public()
  @SerializeOptions({ strategy: 'exposeAll' })
  @ApiOperation({ summary: 'Проверка уникальности логина' })
  @ApiOkResponse({ type: TokenActiveResponse })
  @Get('check-token')
  async token(@Query('token') token: string) {
    const result = await this.service.checkToken(token);
    return plainToInstance(TokenActiveResponse, result);
  }

  @HttpCode(200)
  @Post('reset-password')
  @ApiOperation({ summary: 'Восстановление пароля' })
  @ApiBody({ type: ResetPasswordDto })
  @Public()
  async resetPassword(@Body() dto: ResetPasswordDto) {
    await this.service.resetPassword(dto.token, dto.password);
    return { result: true };
  }

  @HttpCode(200)
  @Get('new-password/:id')
  @ApiOperation({ summary: 'Создание нового пароля' })
  @Public()
  async setNewPassword(@User() user: UserEntity, @Param('id') id: string) {
    await this.service.sendNewPassword(user, id);
    return { result: true };
  }

  @HttpCode(200)
  @ApiOkResponse({ type: EmployeeCardResponse })
  @Post(':id/permissions')
  @Permissions('hr.employees.permissions')
  @ApiOperation({ summary: 'Сохранение доступов' })
  async setPermissions(@Param('id') id: string, @Body() dto: SetUserPermissionsDto) {
    const result = await this.service.setUserPermissions(id, dto);
    return plainToClass(EmployeeCardResponse, result);
  }
}

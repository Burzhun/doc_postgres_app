import {
  Controller,
  Get,
  HttpCode,
  InternalServerErrorException,
  Post,
  Req,
  SerializeOptions,
  Session,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiExcludeEndpoint, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { plainToClass } from 'class-transformer';
import { Session as ExpressSession } from 'express-session';

import { UserEntity } from '../domains/users/entities/user.entity';
import { Public } from '../shared/decorators/public.decorator';
import { User } from '../shared/decorators/user.decorator';

import { LoginDto } from './dto/login-dto';
import { LocalAuthGuard } from './guards/auth-guard.service';
import { LoginResponse } from './responses/login.response';
import { AuthService } from './auth.service';

@SerializeOptions({ strategy: 'exposeAll' })
@Controller('auth')
@ApiTags('Авторизация')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @HttpCode(200)
  @Post('login')
  @ApiOperation({ summary: 'Авторизация' })
  @ApiBody({ type: LoginDto })
  @ApiOkResponse({ type: LoginResponse })
  @UseGuards(LocalAuthGuard)
  @Public()
  async login(@User() user: UserEntity) {
    const activeHiringProcessId = await this.authService.getActiveHiringProcessId(user.id);
    return plainToClass(LoginResponse, {
      result: true,
      activeHiringProcessId,
      spaceId: user.spaceId,
    });
  }

  @HttpCode(200)
  @Post('logout')
  @ApiOperation({ summary: 'Выход из системы' })
  async logOut(@Req() request: any) {
    const logoutError = await new Promise((resolve) => {
      request.logOut({ keepSessionInfo: false }, (error: any) => resolve(error));
    });

    if (logoutError) {
      throw new InternalServerErrorException('Could not log out user');
    }

    return {
      result: true,
    };
  }

  @Public()
  @ApiExcludeEndpoint()
  @Get('protected')
  protected(@Session() session: ExpressSession) {
    return session;
  }
}

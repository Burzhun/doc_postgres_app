import { FormDataRequest } from 'nestjs-form-data';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiConsumes, ApiOkResponse, ApiOperation } from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';

import { Public } from '../../shared/decorators/public.decorator';

import { VerifySignatureDto } from './dto/verify-signature.dto';
import { VerifyNqesResponse } from './responses/verify-nqes.response';
import { NqesService } from './nqes.service';

@Controller('/nqes')
export class GlobalNqesController {
  constructor(private readonly nqesService: NqesService) {}

  @Public()
  @ApiOperation({ summary: 'Проверка подписи УНЭП' })
  @ApiOkResponse({ type: VerifyNqesResponse })
  @ApiConsumes('multipart/form-data')
  @FormDataRequest()
  @HttpCode(200)
  @Post('/verify')
  async verify(@Body() dto: VerifySignatureDto) {
    const result = await this.nqesService.verify(dto);
    return plainToInstance(VerifyNqesResponse, result);
  }
}

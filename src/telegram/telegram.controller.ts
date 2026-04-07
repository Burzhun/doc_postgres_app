import { Body, Controller, Post } from '@nestjs/common';
import { ApiExcludeEndpoint } from '@nestjs/swagger';
import { Public } from 'src/shared/decorators/public.decorator';

import { SendTelegramMessageDto } from './dto/send-message.dto';
import { TelegramService } from './telegram.service';

@Controller('telegram')
export class TelegramController {
  constructor(private readonly telegramService: TelegramService) {}

  @ApiExcludeEndpoint()
  @Post('send-message')
  @Public()
  async sendMessage(@Body() dto: SendTelegramMessageDto) {
    await this.telegramService.sendMessage(dto.phone, dto.message);
    return { success: true };
  }
}

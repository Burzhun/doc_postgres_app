import { TelegrafModuleOptions } from 'nestjs-telegraf';
import { ConfigService } from '@nestjs/config';
import { TelegramModule } from 'src/telegram/telegram.module';

export const TelegramBotName: string = 'KEDO_APP';

export const getTelegramConfig = (configService: ConfigService): TelegrafModuleOptions => {
  return {
    token: configService.get('TELEGRAM_BOT_TOKEN') || '',
    include: [TelegramModule],
    botName: TelegramBotName,
  };
};

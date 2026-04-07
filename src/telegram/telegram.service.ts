import { Ctx, InjectBot, On, Start, Update } from 'nestjs-telegraf';
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { TelegramBotName } from 'src/configs/telegram.config';
import { Public } from 'src/shared/decorators/public.decorator';
import { Context, Markup, Telegraf } from 'telegraf';
import { Repository } from 'typeorm';

import { TelegramChatEntity } from './entities/telegram.entity';
import { TelegramContext } from './telegram.utils';

@Injectable()
@Update()
export class TelegramService {
  constructor(
    @InjectBot(TelegramBotName) private bot: Telegraf<Context>,
    @InjectRepository(TelegramChatEntity) private repo: Repository<TelegramChatEntity>,
  ) {}

  @Public()
  @Start()
  async start(@Ctx() ctx: Context) {
    if (ctx.chat?.id) {
      const telegramContact = await this.repo.findOne({
        where: {
          id: ctx.chat?.id.toString(),
        },
      });
      if (!telegramContact)
        await ctx.reply('Необходимо отправить телефонный номер', {
          ...Markup.keyboard([Markup.button.contactRequest('Send Contact')]).resize(),
        });
      else {
        ctx.reply('Номер уже был добавлен');
      }
    }
  }

  @On('message')
  async text(@Ctx() ctx: TelegramContext) {
    if (ctx.message.contact && ctx.message.chat?.id) {
      const telegramContact = await this.repo.findOne({
        where: {
          id: ctx.chat?.id.toString(),
        },
      });
      if (telegramContact) {
        ctx.reply('Номер уже был добавлен');
      } else {
        await this.repo.save({
          id: ctx.chat?.id.toString(),
          firstname: ctx.message.chat.first_name,
          username: ctx.message.chat.username,
          phone: ctx.message.contact.phone_number,
        });
        ctx.reply('Номер добавлен');
      }
    }
  }

  async sendMessage(phone: string, message: string) {
    const telegramContact = await this.repo.findOne({
      where: {
        phone: phone,
      },
    });
    if (telegramContact) {
      await this.bot.telegram.sendMessage(telegramContact.id, message);
    } else {
      throw new BadRequestException('Контакт не найден');
    }
  }
}

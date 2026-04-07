import { astralPlatformEvents } from '../../../astral-platform/astral.events';
import { EventToPublish } from '../../../astral-platform/generated/data-contracts';

export class SignFileEvent implements EventToPublish {
  code = astralPlatformEvents.usig.sign.file.request;
  consumer = ['usig'];
  data: Record<string, any>;

  constructor(token: string, fileId: string) {
    this.data = {
      ['Токен']: token,
      ['Файл']: fileId,
      ['ТипПодписи']: 'CMS',
      ['ПрисоединитьПодпись']: false,
    };
  }
}

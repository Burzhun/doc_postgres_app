import { astralPlatformEvents } from '../../../astral-platform/astral.events';
import { EventToPublish } from '../../../astral-platform/generated/data-contracts';
import { Gender } from '../people.constants';

type UpdatePersonEventPayload = {
  abonentId: string;
  holderId: string;
  needProlongation?: boolean;
  phoneNumber?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  patronymic?: string | null;
  snils?: string;
  gender?: Gender;
  passportSeries?: string;
  passportNumber?: string;
  passportScanFileId?: string;
  issueApplicationFileId?: string;
  consentPdnFileId?: string;
  birthDate?: string;
};

export class UpdatePersonEventDto implements EventToPublish {
  code = astralPlatformEvents.usig.reg.edit.request;
  consumer = ['usig'];
  data: Record<string, any>;

  constructor(payload: UpdatePersonEventPayload) {
    const holderData: Record<string, any> = {
      ['ИдВладельцаЭП']: payload.holderId,
    };

    const abonentData: Record<string, any> = {};

    if (payload.phoneNumber) {
      holderData['Телефон'] = payload.phoneNumber;
      abonentData['Телефон'] = payload.phoneNumber;
    }

    if (payload.email) {
      holderData['Почта'] = payload.email;
      abonentData['Почта'] = payload.email;
    }

    if (payload.issueApplicationFileId || payload.passportScanFileId || payload.consentPdnFileId) {
      holderData['Документы'] = [];

      if (payload.passportScanFileId) {
        holderData['Документы'].push({
          ['Тип']: 'УдостоверениеЛичности',
          ['Файлы']: [payload.passportScanFileId],
        });
      }

      if (payload.issueApplicationFileId) {
        holderData['Документы'].push({
          ['Тип']: 'Заявление',
          ['Файлы']: [payload.issueApplicationFileId],
        });
      }

      if (payload.consentPdnFileId) {
        holderData['Документы'].push({
          ['Тип']: 'СогласиеНаОбработкуПДн',
          ['Файлы']: [payload.consentPdnFileId],
        });
      }
    }

    this.data = {
      ['ИдАбонента']: payload.abonentId,
    };

    if (Object.keys(holderData).length > 1) {
      this.data['ИзменитьВладельцевЭП'] = [holderData];
    }

    if (Object.keys(abonentData).length) {
      this.data['ИзменитьАтрибутыАбонента'] = abonentData;
    }

    if ('needProlongation' in payload) {
      this.data['Пролонгация'] = payload.needProlongation;
    }
  }
}

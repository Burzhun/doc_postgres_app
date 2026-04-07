import { astralPlatformEvents } from '../../../astral-platform/astral.events';
import { EventData, EventToPublish } from '../../../astral-platform/generated/data-contracts';

export class ProlongLicenseEvent implements EventToPublish {
  code = astralPlatformEvents.usig.reg.edit.request;
  consumer = ['usig'];
  data: EventData;

  constructor(abonentId: string) {
    this.data = {
      ['ИдАбонента']: abonentId,
      ['Пролонгация']: true,
    };
  }
}

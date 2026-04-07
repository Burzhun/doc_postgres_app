import { astralPlatformEvents } from '../../../astral-platform/astral.events';
import { EventData, EventToPublish } from '../../../astral-platform/generated/data-contracts';

type ActivateTokenEventPayload = {
  token: string;
  getTokenResponseEventId: string;
  code: string;
};

export class ActivateTokenEvent implements EventToPublish {
  code = astralPlatformEvents.usig.token.activate.request;
  consumer = ['usig'];
  data: EventData;
  parent: string;

  constructor(payload: ActivateTokenEventPayload) {
    this.parent = payload.getTokenResponseEventId;
    this.data = {
      ['Токен']: payload.token,
      ['КодАктивации']: payload.code,
    };
  }
}

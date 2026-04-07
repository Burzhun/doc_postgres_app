import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

import { astralPlatformEvents } from './astral.events';

@Injectable()
export class AstralEventsErrorsListener {
  private logger = new Logger(AstralEventsErrorsListener.name);

  constructor() {}

  @OnEvent(astralPlatformEvents.client.error)
  handleClientError(payload: any) {
    this.logger.error(payload);
    return false;
  }

  @OnEvent(astralPlatformEvents.server.error)
  handleServerError(payload: any) {
    this.logger.error(payload);
    return false;
  }
}

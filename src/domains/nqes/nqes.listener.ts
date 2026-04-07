import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

import { astralPlatformEvents } from '../../astral-platform/astral.events';
import { EventMeta } from '../../astral-platform/generated/data-contracts';

import { RegisterNqesRequestCheckStatus } from './entities/nqes-register-request.entity';
import { NqesService } from './nqes.service';
import { RegisterAbonentResponsePayload } from './nqes.types';

@Injectable()
export class NqesListener {
  private logger = new Logger(NqesListener.name);
  constructor(private readonly service: NqesService) {}

  @OnEvent(astralPlatformEvents.usig.notify.check.failure)
  async handleCheckFailure(event: EventMeta) {
    if (!event.parent) {
      this.logger.warn(
        `Не удалось обработать событие ${event.code}, id: ${event.id}. Не указан parent.`,
      );
      return false;
    }
    return await this.service.setIssueRequestCheckStatus(
      event.parent,
      RegisterNqesRequestCheckStatus.FAILURE,
      JSON.stringify(event.data),
    );
  }

  @OnEvent(astralPlatformEvents.usig.notify.check.success)
  async handleCheckSuccess(event: EventMeta) {
    if (!event.parent) {
      this.logger.warn(
        `Не удалось обработать событие ${event.code}, id: ${event.id}. Не указан parent.`,
      );
      return false;
    }

    return await this.service.setIssueRequestCheckStatus(
      event.parent,
      RegisterNqesRequestCheckStatus.SUCCESS,
    );
  }

  @OnEvent(astralPlatformEvents.usig.notify.complete)
  async handleCheckComplete(event: EventMeta) {
    if (!event.parent) {
      this.logger.warn(
        `Не удалось обработать событие ${event.code}, id: ${event.id}. Не указан parent.`,
      );
      return false;
    }

    return await this.service.completeIssueRequest(event.parent);
  }

  @OnEvent(astralPlatformEvents.usig.reg.response)
  async handleRegisterAbonentEvent(event: EventMeta) {
    if (!event.parent) {
      this.logger.warn(
        `Не удалось обработать событие ${event.code}, id: ${event.id}. Не указан parent.`,
      );
      return false;
    }

    return await this.service.saveAbonentCerts(
      event.parent,
      event.data as RegisterAbonentResponsePayload,
    );
  }

  @OnEvent(astralPlatformEvents.usig.reg.epgu.notify)
  async setEpguIdentificationPassed(event: EventMeta) {
    if (!event.parent) {
      this.logger.warn(
        `Не удалось обработать событие ${event.code}, id: ${event.id}. Не указан parent.`,
      );
      return false;
    }

    await this.service.setEpguIdentificationPassedAt(event.parent);
    return true;
  }

  @OnEvent(astralPlatformEvents.client.error)
  async handleClientError(event: EventMeta) {
    const handled = await this.service.handleTokenActivationError(event);
    if (handled) return true;

    if (event.parent && 'code' in event.data) {
      return await this.service.setIssueRequestError(
        event.parent,
        event.data.code,
        event.data.detail ?? event.data.title,
      );
    }

    return false;
  }

  @OnEvent(astralPlatformEvents.server.error)
  async handleServerError(event: EventMeta) {
    const handled = await this.service.handleTokenActivationError(event);
    if (handled) return true;

    if (event.parent && 'code' in event.data) {
      return await this.service.setIssueRequestError(
        event.parent,
        event.data.code,
        event.data.detail ?? event.data.title,
      );
    }

    return false;
  }

  @OnEvent(astralPlatformEvents.usig.token.response)
  async handleTokenResponse(event: EventMeta) {
    return await this.service.setSignProcessToken(event);
  }

  @OnEvent(astralPlatformEvents.usig.token.activate.response)
  async handleTokenActivatedResponse(event: EventMeta) {
    return await this.service.requestFileSigning(event);
  }

  @OnEvent(astralPlatformEvents.usig.sign.file.response)
  async handleSignFileResponse(event: EventMeta) {
    return await this.service.handleSignFileResponse(event);
  }

  @OnEvent(astralPlatformEvents.usig.send.docs.response)
  async handleSendDocsResponse(event: EventMeta) {
    return await this.service.handleSendDocsResponse(event);
  }
}

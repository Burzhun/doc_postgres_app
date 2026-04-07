import { BadRequestException, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2, EventEmitterReadinessWatcher } from '@nestjs/event-emitter';
import { Cron } from '@nestjs/schedule';
import { CancelablePromise } from 'eventemitter2';

import { EventMeta, EventResult, EventToPublish } from './generated/data-contracts';
import { astralPlatformEvents } from './astral.events';
import { AstralApiService } from './astral-api.service';

@Injectable()
export class AstralEventsService implements OnModuleInit {
  private logger = new Logger(AstralEventsService.name);
  private astralEventsEnabled = true;
  private isProcessingUnconfirmed = false;

  constructor(
    private readonly apiService: AstralApiService,

    private readonly eventEmitter: EventEmitter2,
    private readonly configService: ConfigService,
    private readonly emitterReadinessWatcher: EventEmitterReadinessWatcher,
  ) {
    this.astralEventsEnabled = this.configService.get('ASTRAL_EVENTS_DISABLED') !== 'true';
    this.isProcessingUnconfirmed = !this.astralEventsEnabled;
  }

  onModuleInit() {
    this.logger.log(`Запуск long polling astral platform /events`);
    if (this.astralEventsEnabled) this.startLongPolling();
  }

  private async delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private async startLongPolling() {
    while (true) {
      try {
        const response = await this.apiService.getEvents({ timeout: 30 });
        const events = response.data.events ?? [];
        if (response.data.status !== 200) {
          throw new Error(`Получен некорректный статус\n${JSON.stringify(response.data, null, 2)}`);
        }

        for (const event of events) {
          await this.emitterReadinessWatcher.waitUntilReady();
          const shouldConfirm = await this.handleEvent(event);

          if (shouldConfirm) {
            await this.confirmEvent(event.id);
          }
        }
      } catch (e) {
        if (e instanceof Error) {
          this.logger.error(`Ошибка получения событий ${e.name}: ${e.message}`);
        } else {
          this.logger.error('Ошибка получения событий');
        }
        await this.delay(5000);
      }
    }
  }

  @Cron('*/5 * * * * *')
  private async processUnconfirmedEvents(): Promise<void> {
    if (this.isProcessingUnconfirmed) {
      return;
    }

    this.isProcessingUnconfirmed = true;

    try {
      const unconfirmedResponse = await this.apiService.getUnconfirmedEvents();
      const unconfirmedEvents = unconfirmedResponse.data.events ?? [];

      if (unconfirmedEvents.length) {
        this.logger.log(`Найдено ${unconfirmedEvents.length} неподтвержденных событий`);
      }

      for (const event of unconfirmedEvents) {
        console.log(event);

        const shouldConfirm = await this.handleEvent(event);
        if (shouldConfirm) {
          await this.confirmEvent(event.id);
        }
      }
    } catch (e) {
      if (e instanceof Error) {
        this.logger.error(`Ошибка обработки неподтвержденных событий ${e.name}: ${e.message}`);
      } else {
        this.logger.error('Ошибка обработки неподтвержденных событий');
      }
    } finally {
      this.isProcessingUnconfirmed = false;
    }
  }

  private async handleEvent(event: EventMeta): Promise<boolean> {
    this.logger.log(`Получено событие ${event.code}, id: ${event.id}`);
    try {
      const results = await this.eventEmitter.emitAsync(event.code, event);

      // Подтверждаем только если хотя бы один обработчик вернул true
      const shouldConfirm = results.some((r) => r === true);
      if (shouldConfirm) {
        return true;
      } else {
        this.logger.log(`Событие ${event.code}, id: ${event.id} пропущено`);
        return false;
      }
    } catch (e) {
      this.logger.error(`Ошибка при обработке события ${event.id} с кодом ${event.code}`);
      return false;
    }
  }

  private async confirmEvent(eventId: string): Promise<void> {
    try {
      await this.apiService.confirmEvents(eventId);
      this.logger.log(`Событие ${eventId} подтверждено`);
    } catch (error) {
      this.logger.error(`Ошибка подтверждения события ${eventId}`, error);
    }
  }

  async publishEvent(event: EventToPublish): Promise<EventResult | void> {
    try {
      const response = await this.apiService.publishEvents([event]);
      if ('id' in response.data) {
        throw new Error(
          `Статус ${response.data.status}, код ${response.data.code}${response.data.detail ? ', описание: ' + response.data.detail : ''}`,
        );
      } else if (response.data.events.length) {
        const eventMeta = response.data.events[0];
        if (eventMeta.errors && eventMeta.errors.length) {
          console.log('EVENT_META');
          console.log(eventMeta);
          throw new Error(eventMeta.errors.join(', '));
        }
      }

      this.logger.log(`Событие ${event.code} опубликовано`);
      return response.data.events[0];
    } catch (error) {
      console.error(error);
      this.logger.error(`Ошибка публикации события ${event.code}`, error);
    }
  }

  async waitFor(
    eventName: string,
    parentId: string,
    options?: { handleErrors?: boolean; timeout?: number },
  ) {
    const handleErrors = options?.handleErrors ?? true;
    const timeout = options?.timeout ?? 0;

    const promises: CancelablePromise<any[]>[] = [];

    const mainPromise = this.eventEmitter.waitFor(eventName, {
      handleError: false,
      timeout,
      filter: (e) => e.parent === parentId,
      Promise: Promise,
      overload: false,
    });
    promises.push(mainPromise);

    let clientErrorPromise: CancelablePromise<any[]>;
    let serverErrorPromise: CancelablePromise<any[]>;

    if (handleErrors) {
      clientErrorPromise = this.eventEmitter.waitFor(astralPlatformEvents.client.error, {
        handleError: false,
        timeout,
        filter: (e) => e.parent === parentId,
        Promise: Promise,
        overload: false,
      });
      serverErrorPromise = this.eventEmitter.waitFor(astralPlatformEvents.server.error, {
        handleError: false,
        timeout,
        filter: (e) => e.parent === parentId,
        Promise: Promise,
        overload: false,
      });

      promises.push(clientErrorPromise, serverErrorPromise);
    }

    const [event] = await Promise.race(promises);
    for (const promise of promises) {
      promise.cancel('received other response');
    }

    if (
      event.code === astralPlatformEvents.client.error ||
      event.code === astralPlatformEvents.server.error
    ) {
      this.logger.error(event.data);
      throw new BadRequestException({
        code: event.data.code,
        message: event.data.title,
        detail: event.data.detail,
      });
    }

    return event as EventMeta;
  }
}

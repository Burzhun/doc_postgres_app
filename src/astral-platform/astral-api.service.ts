import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { AxiosResponse } from 'axios';
import FormData from 'form-data';
import { lastValueFrom } from 'rxjs';

import { EventsList, EventToPublish } from './generated/data-contracts';
import {
  ConfirmEventsResponse,
  GetEventByIdResponse,
  GetFileMetaResponse,
  PostFileResponse,
  PublishEventResponse,
} from './astral.types';

@Injectable()
export class AstralApiService {
  constructor(private readonly httpService: HttpService) {}

  getEvents(params?: { timeout?: number; limit?: number }): Promise<AxiosResponse<EventsList>> {
    return lastValueFrom(this.httpService.get<EventsList>('/events', { params }));
  }

  publishEvents(events: EventToPublish[]): Promise<AxiosResponse<PublishEventResponse>> {
    return lastValueFrom(this.httpService.post<PublishEventResponse>(`/events`, { events }));
  }

  confirmEvents(eventIdOrArray: string | string[]): Promise<AxiosResponse<ConfirmEventsResponse>> {
    return lastValueFrom(
      this.httpService.post<ConfirmEventsResponse>(`/events/confirm`, {
        events_id: typeof eventIdOrArray === 'string' ? [eventIdOrArray] : eventIdOrArray,
      }),
    );
  }

  getEventById(eventId: string): Promise<AxiosResponse<GetEventByIdResponse>> {
    return lastValueFrom(this.httpService.get<GetEventByIdResponse>(`/events/${eventId}`));
  }

  getUnconfirmedEvents(params?: { limit: number }): Promise<AxiosResponse<EventsList>> {
    return lastValueFrom(this.httpService.get<EventsList>(`/events/unconfirmed`, { params }));
  }

  postFile(
    file: Uint8Array,
    filename: string,
    ttl = 600,
  ): Promise<AxiosResponse<PostFileResponse>> {
    const formData = new FormData();
    formData.append('file', Buffer.from(file), {
      filename,
      contentType: 'application/octet-stream',
    });

    return lastValueFrom(
      this.httpService.post<PostFileResponse>(`/files?ttl=${ttl}`, formData, {
        headers: formData.getHeaders(),
      }),
    );
  }

  getFile(id: string) {
    return lastValueFrom(
      this.httpService.get<Buffer>(`/files/${id}`, { responseType: 'arraybuffer' }),
    );
  }

  getFileMeta(id: string): Promise<AxiosResponse<GetFileMetaResponse>> {
    return lastValueFrom(this.httpService.get<GetFileMetaResponse>(`/files/${id}.json`));
  }
}

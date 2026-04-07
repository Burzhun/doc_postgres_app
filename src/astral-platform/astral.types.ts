import {
  BadResponse,
  EventMeta,
  EventResult,
  FileMeta,
  SuccessResponse,
} from './generated/data-contracts';

export type PublishEventSuccessResponse = SuccessResponse & { events: EventResult[] };
export type PublishEventResponse = PublishEventSuccessResponse | BadResponse;
export type ConfirmEventsResponse = (SuccessResponse & { count: number }) | BadResponse;
export type GetEventByIdResponse = (SuccessResponse & { events: [EventMeta] }) | BadResponse;
export type PostFileResponse = (SuccessResponse & { files: FileMeta[] }) | BadResponse;
export type GetFileMetaResponse = (SuccessResponse & { file: FileMeta }) | BadResponse;

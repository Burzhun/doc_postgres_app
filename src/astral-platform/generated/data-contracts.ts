/* eslint-disable */
/* tslint:disable */
// @ts-nocheck
/*
 * ---------------------------------------------------------------
 * ## THIS FILE WAS GENERATED VIA SWAGGER-TYPESCRIPT-API        ##
 * ##                                                           ##
 * ## AUTHOR: acacode                                           ##
 * ## SOURCE: https://github.com/acacode/swagger-typescript-api ##
 * ---------------------------------------------------------------
 */

/** Хранилище файлов */
export enum Storage {
  Standard = 'standard',
  Cold = 'cold',
}

/** @pattern ^[a-f0-9]{32}$ */
export type Uuid = string;

/** Поля положительного ответа на запросы к API */
export interface SuccessResponse {
  /**
   * HTTP-статус ответа
   * @min 100
   * @max 600
   */
  status: number;
  /**
   * Ссылка на документацию по ошибке, или about:blank, если ошибки нет
   * @format uri
   */
  type: string;
  /** Краткое описание результата запроса, не зависит от данных */
  title: string;
}

/** Поля отрицательного ответа на запросы к API */
export type BadResponse = SuccessResponse & {
  id: Uuid;
  /** Код ошибки */
  code: string;
  /**
   * Момент создания ответа
   * @format date-time
   */
  created: string;
  /** Развернутое описание результата, зависит от данных */
  detail?: string;
};

/** Файл во внутреннем хранилище Платформы, который можно скачать или использовать в сервисах */
export interface FileMeta {
  id: Uuid;
  /** Оригинальное название файла, заданное участником или сервисом при загрузке */
  name: string;
  /** Тип содержимого */
  mime: string;
  /**
   * Размер в байтах
   * @min 1
   * @max 134217728
   */
  size: number;
  /** Хранилище файлов */
  storage?: Storage;
  /** хэш-файла */
  sha256: string;
  /** Время хранения файла, в секундах */
  ttl?: Ttl;
  /**
   * Момент создания файла
   * @format date-time
   */
  created: string;
  /**
   * Момент последнего обновления
   * @format date-time
   */
  updated: string;
  /** Список контроля доступа. Кому были выданы права на чтение и модификацию объекта */
  acl: Acl;
}

/** Список контроля доступа. Кому были выданы права на чтение и модификацию объекта */
export interface Acl {
  owner: Uuid;
  /** Записи прав доступа участников, в формате `serviceID`: `rwx`, где rwx - маска доступа */
  access: Record<string, string>;
}

/**
 * Время хранения файла, в секундах
 * @min 60
 * @max 15552000
 */
export type Ttl = number;

/** Содержимое события, соответствующее его коду в виде объекта */
export type EventData = Record<string, any>;

/**
 * Идентификаторы участников системы, которые должны получить данное событие
 * @min 1
 */
export type EventConsumer = string[];

/** Структура успешно опубликованного события */
export interface EventMeta {
  id: Uuid;
  /** Код события */
  code: string;
  parent?: Uuid;
  /** Идентификаторы участников системы, которые должны получить данное событие */
  consumer: EventConsumer;
  /** Идентификатор участника системы, который отправил данное событие */
  producer: string;
  /**
   * Момент создания события
   * @format date-time
   */
  created: string;
  /** Содержимое события, соответствующее его коду в виде объекта */
  data: EventData;
}

/** Структура, возвращающая результат валидации события, согласно схеме сервиса */
export type EventResult = {
  id?: Uuid;
  /** Код события */
  code?: string;
  parent?: Uuid;
  /**
   * Список ошибок при публикации
   * @min 1
   */
  errors?: string[];
  /**
   * Момент генерации ответа
   * @format date-time
   */
  created?: string;
  /** Идентификаторы участников системы, которые должны получить данное событие */
  consumer?: EventConsumer;
  /** Идентификатор участника системы, который отправил данное событие */
  producer?: string;
  /** Содержимое события, соответствующее его коду в виде объекта */
  data?: EventData;
};

/** Структура для отправки событий к API */
export interface EventToPublish {
  /** Код события */
  code: string;
  parent?: Uuid;
  /** Идентификаторы участников системы, которые должны получить данное событие */
  consumer: EventConsumer;
  /** Содержимое события, соответствующее его коду в виде объекта */
  data: EventData;
}

export type EventsList = SuccessResponse & {
  events?: EventMeta[];
};

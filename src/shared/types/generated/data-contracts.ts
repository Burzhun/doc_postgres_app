/* eslint-disable */
/* tslint:disable */
/*
 * ---------------------------------------------------------------
 * ## THIS FILE WAS GENERATED VIA SWAGGER-TYPESCRIPT-API        ##
 * ##                                                           ##
 * ## AUTHOR: acacode                                           ##
 * ## SOURCE: https://github.com/acacode/swagger-typescript-api ##
 * ---------------------------------------------------------------
 */

export interface ApplicationAdmissionReject {
  errors: Errors;
  data: ApplicationAdmissionRejectData;
}

export interface ApplicationAdmissionRejectData {
  /**
   * Идентификатор заявления
   * @example "3dc417ad-8d01-11ef-8051-347df65226fe"
   */
  sync1cId: string;
  /**
   * причина отказа
   * @example ""
   */
  rejectReason: string;
  /**
   * статус документа
   * @example "Отказано"
   */
  status: 'Черновик' | 'Подготовлен' | 'Согласовано' | 'Отказано';
}

export interface ApplicationAdmissionRejectPost {
  /**
   * Идентификатор заявления
   * @example "3dc417ad-8d01-11ef-8051-347df65226fe"
   */
  requestId: string;
  /**
   * причина отказа
   * @example "время производства"
   */
  rejectReason?: string;
}

export interface SignGet {
  errors: Errors;
  data: SignGetData;
}

export interface SignGetData {
  /**
   * Идентификатор документа
   * @example "3dc417ad-8d01-11ef-8051-347df65226fe"
   */
  sync1cId: string;
  /**
   * статус документа
   * @example "Согласовано"
   */
  status: 'Черновик' | 'Подготовлен' | 'Согласовано' | 'Отказано';
  /**
   * Идентификатор подписи
   * @example "3633b7ec-8e0d-11ef-8051-347df65226fe"
   */
  signId: string;
  /**
   * Идентификатор печатного файла
   * @example "3dc417af-8d01-11ef-8051-347df65226fe"
   */
  printFileId: string;
  /**
   * Дата начала отпуска
   * @example "2024-10-01T00:00:00.000Z"
   */
  startDate: string;
  /**
   * Дата окончания отпуска
   * @example "2024-10-10T00:00:00.000Z"
   */
  endDate: string;
  /**
   * Дата подписания документа
   * @example "2024-10-19T03:05:00.000Z"
   */
  Datasignatures: string;
  /**
   * номер сертификата подписи
   * @example "A8 09 U1 O9 U1 H2"
   */
  CertificateNumber: string;
  /**
   * кем выдана подпись
   * @example "ООО Калуга Астрал"
   */
  Issuer: string;
  /**
   * кому выдана подпись
   * @example "Рамазанова Мария Петровна"
   */
  Issued: string;
}

export interface SignPost {
  /**
   * Идентификатор сотрудника который подписывает файл
   * @example "1f6c7529-1386-11e7-a40e-003048fef484"
   */
  employeeId: string;
  /**
   * Дата начала периода действия подписи
   * @example "20231001"
   */
  startDate: string;
  /**
   * Дата окончания периода действия подписи
   * @example "20241010"
   */
  endDate: string;
  /**
   * Дата подписания документа
   * @example "20241010235353"
   */
  Datasignatures: string;
  /**
   * номер сертификата подписи
   * @example "A8 09 U1 O9 U1 H2"
   */
  CertificateNumber: string;
  /**
   * кем выдана подпись
   * @example "ООО Калуга Астрал"
   */
  Issuer: string;
  /**
   * кому выдана подпись
   * @example "Рамазанова Мария Петровна"
   */
  Issued: string;
  /**
   * наименование файла подписи
   * @example ""
   */
  filename: string;
  /**
   * данные файла подписи в base64
   * @example ""
   */
  data: string;
}

export interface ApplicationAdmission {
  errors: Errors;
  data: ApplicationAdmissionData;
}

export interface ApplicationAdmissionData {
  /**
   * Идентификатор заявления
   * @example "3dc417ad-8d01-11ef-8051-347df65226fe"
   */
  sync1cId: string;
  /**
   * Идентификатор сотрудника
   * @example "1f6c7529-1386-11e7-a40e-003048fef484"
   */
  employeeId: string;
  /**
   * комментарий к заявлению
   * @example "Какой то комментарий"
   */
  comment: string;
  /**
   * Дата начала отпуска
   * @example "2024-10-01T00:00:00.000Z"
   */
  startDate: string;
  /**
   * Дата окончания отпуска
   * @example "2024-10-10T00:00:00.000Z"
   */
  endDate: string;
  /**
   * статус документа
   * @example "Черновик"
   */
  status: 'Черновик' | 'Подготовлен' | 'Согласовано' | 'Отказано';
  /**
   * количество дней отпуска
   * @example 10
   */
  days: number;
  /**
   * Идентификатор организации
   * @example "395aa895-af38-11e3-90d0-003048fef484"
   */
  organizationId: string;
  /**
   * Идентификатор руководителя (физ лица)
   * @example "08a89250-bfa0-11e7-8d9f-003048fef484"
   */
  managerPersonId: string;
  /**
   * Идентификатор файла
   * @example "3dc417ae-8d01-11ef-8051-347df65226fe"
   */
  fileId: string;
  /**
   * Идентификатор файла для печати
   * @example "3dc417af-8d01-11ef-8051-347df65226fe"
   */
  printFileId: string;
}

export interface ApplicationAdmissionPost {
  /**
   * Идентификатор сотрудника
   * @example "1f6c7529-1386-11e7-a40e-003048fef484"
   */
  employeeId: string;
  /**
   * комментарий к заявлению
   * @example "Какой то комментарий"
   */
  comment?: string;
  /**
   * Дата начала отпуска
   * @example "20241001"
   */
  startDate: string;
  /**
   * Дата окончания отпуска
   * @example "20241010"
   */
  endDate: string;
}

export interface Positions {
  errors: Errors;
  /**
   * количество всего штатных должностей
   * @example 151
   */
  total: number;
  data: PositionsData[];
}

export interface PositionsData {
  /**
   * идентификатор должности
   * @example "8c68e8b0-5871-11ef-b0f8-00155d102130"
   */
  sync1cId: string;
  /**
   * идентификатор отдела
   * @example "80b989d5-aa1a-11e9-ba8c-48df37367f01"
   */
  departmentId: string | null;
  /**
   * наименование должности
   * @example "Начальник цеха"
   */
  name: string;
  /**
   * должность закрыта
   * @example false
   */
  closed: boolean;
  /**
   * дата утверждения должности
   * @example "2024-01-01T00:00:00.000Z"
   */
  createdAt: string;
}

export interface Departments {
  errors: Errors;
  data: DepartmentsData[];
}

export interface DepartmentsData {
  /**
   * идентификатор отдела
   * @example "92e3528f-aa1a-11e9-ba8c-48df37367f01"
   */
  sync1cId: string;
  /**
   * идентификатор родителя отдела
   * @example "80b989d5-aa1a-11e9-ba8c-48df37367f01"
   */
  parentId: string | null;
  /**
   * наименование отдела
   * @example "Производственный цех"
   */
  name: string;
  /**
   * подразделение расформировано
   * @example false
   */
  closed: boolean;
  /**
   * дата утверждения отдела
   * @example "2024-01-01T00:00:00.000Z"
   */
  createdAt: string;
}

export interface Employees {
  errors: Errors;
  /**
   * количество всего сотрудников
   * @example 835
   */
  total: number;
  data: EmployeesData[];
}

export interface EmployeesData {
  /**
   * идентификатор сотрудника
   * @example "c6a6a1eb-4338-11ef-bac9-503eaa06a2cf"
   */
  sync1cId: string;
  /**
   * идентификатор физического лица
   * @example "30f9d482-1288-11dd-91a9-00137267e611"
   */
  personId: string;
  /**
   * идентификатор организации
   * @example "395aa895-af38-11e3-90d0-003048fef484"
   */
  organizationId: string;
  /**
   * идентификатор отдела (подразделения)
   * @example "88b9889e-b3d9-11ec-ba9f-48df37367f03"
   */
  departmentId: string;
  /**
   * идентификатор должности (по штату)
   * @example "88b9889e-b3d9-11ec-ba9f-48df37367f03"
   */
  positionId: string;
  /**
   * дата приема на работу
   * @example "2024-01-01T00:00:00.000Z"
   */
  createdAt: string;
  /**
   * дата увольнения
   * @example "2024-01-01T00:00:00.000Z"
   */
  firedAt: string | null;
}

export interface Persons {
  errors: Errors;
  /**
   * количество всего физических лиц
   * @example 811
   */
  total: number;
  data: PersonsData[];
}

export interface PersonsData {
  /**
   * идентификатор физического лица
   * @example "c6a6a1eb-4338-11ef-bac9-503eaa06a2cf"
   */
  sync1cId: string;
  /**
   * наименование физического лица
   * @example "Рыбин Давид Михайлович"
   */
  fullName: string;
  /**
   * Дата рождения физического лица
   * @example "2008-05-04T00:00:00.000Z"
   */
  birthDate: string | null;
  /**
   * email физического лица
   * @example "proba@mail.ru"
   */
  email: string | null;
  /**
   * мобильный телефон физического лица
   * @example "+79132371111"
   */
  phoneNumber: string;
}

export interface Organizations {
  errors: Errors;
  data: OrganizationsData[];
}

export interface OrganizationsData {
  /**
   * идентификатор организации
   * @example "68fc828c-03e7-11de-878d-00137267e611"
   */
  sync1cId: string;
  /**
   * наименование организации
   * @example "Эффектум С.Н. ИП"
   */
  name: string;
  /**
   * ИНН организации
   * @example "165001096136"
   */
  inn: string;
}

export interface EchoAuth {
  errors: Errors;
  data: Data;
}

export interface Errors {
  /**
   * Есть или нет ошибки
   * @example false
   */
  exist: boolean;
  /**
   * Если exist = true Тогда выводит описание ошибки
   * @example ""
   */
  title: string;
}

export interface Data {
  /**
   * Идентификатор пользователя
   * @example "d96d3a04-f209-11ed-8026-347df65226fe"
   */
  guid: string;
}

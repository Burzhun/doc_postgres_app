export enum HiringDocumentsListErrors {
  NOT_FOUND = 'Список документов не найден',
  DOCUMENTS_REPEATED = 'Типы документов в списке не могут повторяться',
  DOCUMENT_TYPES_NOT_FOUND = 'Типы документов с id {ids} не найдены',
}

export enum HiringRegulationsListErrors {
  NOT_FOUND = 'Список ЛНА не найден',
  DOCUMENTS_NOT_COMPLETED = 'Документооборот по документам с id {ids} не завершен',
  DOCUMENTS_NOT_FOUND = 'Документы с id {ids} не найдены',
  DOCUMENTS_REPEATED = 'Документы в списке не могут повторяться',
}

export enum HiringProcessMessages {
  LOAD_DOCUMENTS = 'Необходимо загрузить документы для трудоустройства, перейдите по ссылке:',
  CHECK_OUT_REGULATIONS = 'Ознакомьтесь с ЛНА для трудоустройства:',
}

export enum HiringProcessErrors {
  PROCESS_NOT_FOUND = 'Процесс трудоустройства не найден',
  ORGANIZATION_NOT_FOUND = 'Организация с указанным ID не найдена',
  DEPARTMENT_NOT_FOUND = 'Отдел с указанным ID не найдена',
  POSITION_NOT_FOUND = 'Должность с указанным ID не найдена',
  RESPONSIBLE_PERSON_NOT_FOUND = 'Ответственный с указанным ID не найден',
  IDENTIFICATION_TYPE_NEEDED = 'Для выпуска сертификата необходимо указать способ идентификации',
  NQES_ALREADY_ISSUING = 'Редактирование недоступно при активной заявке на выпуск НЭП',
  NQES_ALREADY_ISSUED = 'Редактирование недоступно, сертификат уже выпущен',
  DOCUMENT_LIST_NOT_FOUND = 'Список документов с указанным ID не найден',
  REGULATIONS_LIST_NOT_FOUND = 'Список ЛНА с указанным ID не найден',
  DOCUMENTS_LIST_EMPTY = 'Список документов не должен быть пустым',
  CHECK_DOCUMENTS = 'Требуется исправить документы, для исправления перейдите по ссылке:',
  DOCUMENTS_LIST_NOT_SET = 'Список документов не указан',
  REGUATIONS_LIST_NOT_SET = 'Список ЛНА не указан',
  PHONE_EMPTY = 'Не заполнен номер телефона',
  EMAIL_EMPTY = 'Не заполнена почта',
  DOCUMENTS_SKIP_NOT_AVAILABLE = 'Пропуск этапа документов недоступен, запрос уже был отправлен',
  REGUATIONS_SKIP_NOT_AVAILABLE = 'Пропуск этапа ЛНА недоступен в текущем статусе',
  CANT_CANCEL_COMPLETED_PROCESS = 'Нельзя отменить завершенный процесс',
  CANT_COMPLETE_CANCELLED_PROCESS = 'Нельзя завершить отмененный процесс',
  ALREADY_COMPLETED = 'Процесс уже завершен',
  CANDIDATE_DATA_INCOMPLETE = 'Не заполнены обязательные данные кандидата: {fields}',
  CANDIDATE_USER_NOT_FOUND = 'У кандидата отсутствует учетная запись',
  DOCUMENTS_NOT_COMPLETED = 'Не по всем документам завершен документооборот',
  MAX_FILE_SIZE_10 = 'Размер файла превышает максимально допустимый (10 МБ)',
  FILE_NOT_FOUND = 'Файл не найден в приложениях процесса" (для удаления)',
  NOT_REJECTED_FIX = 'Запрос на исправление обрабатывается, только если статус процесса "Документы отклонены" и есть отклоненные документы',
  DOCUMENT_TYPES_NOT_FOUND = 'Типы документов с id {ids} не найдены',
  DOCUMENT_TYPE_NOT_FOUND = 'Тип документов не найден',
  DOCUMENTS_NOT_FOUND = 'Документы с id {ids} не найдены',
  EDIT_LOADED_FILES = 'Изменять запрашиваемые документы можно до момента, пока сотрудник не начал загружать их',
  FILE_NOT_REQUIRED = 'Данный документ не указан в списке необходимых',
  BAD_INVITATION = 'Некорректное приглашение',
  REQUIRED_DOCUMENT_FILE_NOT_FOUND = 'Не найден файл',
  REQUIRED_DOCUMENTS_SKIPPED = 'Этап запрашиваемых документов пропущен',
  REQUIRED_DOCUMENTS_ACCEPTED = 'Запрашиваемые документы уже приняты',
  REQUIRED_DOCUMENTS_NOT_REQUESTED = 'Запрашиваемые документы еще не были запрошены у кандидата',
}

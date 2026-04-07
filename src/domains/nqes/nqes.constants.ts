export enum IssueNqesType {
  PERSONAL = 'PERSONAL',
  EPGU = 'EPGU',
}

export const NqesErrors = {
  // Person
  PERSON_NOT_FOUND: 'Не найдено физ. лицо с указанным id',
  NQES_APPLICATION_NOT_ATTACHED_PERSON: 'К физ. лицу не прикреплено заявление на выпуск УНЭП',
  PASSPORT_SCAN_NOT_ATTACHED_PERSON: 'К физ. лицу не прикреплен скан паспорта',
  CONSENT_PDN_NOT_ATTACHED_PERSON:
    'К физ. лицу не прикреплен скан согласия на обработку персональных данных',
  ABONENT_NOT_LINKED: 'К физ. лицу не привязан абонент',
  LICENSE_PROLONG_TOO_EARLY:
    'Продление лицензии возможно не ранее, чем за 30 дней до окончания ее действия',

  // Candidate
  CANDIDATE_NOT_FOUND: 'Не найден кандидат с указанным id',
  NQES_APPLICATION_NOT_ATTACHED_CANDIDATE: 'К кандидату не прикреплено заявление на выпуск УНЭП',
  PASSPORT_SCAN_NOT_ATTACHED_CANDIDATE: 'К кандидату не прикреплен скан паспорта',
  CONSENT_PDN_NOT_ATTACHED_CANDIDATE:
    'К кандидату не прикреплен скан согласия на обработку персональных данных',
  CANDIDATE_NAME_MISSING: 'У кандидата не указано имя или фамилия',
  CANDIDATE_PASSPORT_ISSUER_MISSING: 'У кандидата не указано кем выдан паспорт',
  CANDIDATE_SNILS_MISSING: 'У кандидата не указан снилс',
  CANDIDATE_PASSPORT_ISSUE_DATE_MISSING: 'У кандидата не указана дата выдачи паспорта',
  CANDIDATE_BIRTH_DATE_MISSING: 'У кандидата не указана дата рождения',
  CANDIDATE_DEPARTMENT_CODE_MISSING: 'У кандидата не указан код подразделения',
  CANDIDATE_PASSPORT_SERIES_MISSING: 'У кандидата не указана серия паспорта',
  CANDIDATE_PASSPORT_NUMBER_MISSING: 'У кандидата не указан номер паспорта',
  CANDIDATE_INN_MISSING: 'У кандидата не указан инн',
  CANDIDATE_BIRTH_PLACE_MISSING: 'У кандидата не указано место рождения',

  // Issue request
  ISSUE_REQUEST_ALREADY_EXISTS: 'Нельзя выпустить новый УНЭП. Перевыпустите текущий.',
  PUBLISH_REGISTER_EVENT_FAILED: 'Не удалось опубликовать событие usig.reg.request',

  // Astral file upload
  PASSPORT_SCAN_UPLOAD_ERROR: 'Ошибка сохранения скана паспорта',
  NQES_APPLICATION_UPLOAD_ERROR: 'Ошибка сохранения заявления на выпуск УНЭП',
  CONSENT_PDN_UPLOAD_ERROR: 'Ошибка сохранения согласия на обработку ПДн',

  // Certificate
  CERTIFICATE_NOT_FOUND: 'Сертификат не найден',
  CERTIFICATE_NOT_EXISTS: 'Сертификата не существует',
  CERTIFICATES_LOAD_FAILED: 'Не удалось загрузить сертификаты',
  FILE_NOT_FOUND: 'Файл не найден',

  // Sign process / token
  SIGN_PROCESS_NOT_FOUND: 'Процесс подписания не найден',
  TOKEN_NOT_RECEIVED: 'Токен еще не получен',
  TOKEN_ACTIVATION_ERROR: 'Ошибка активации токена',
  REQUEST_TOKEN_EVENT_FAILED: 'Не удалось опубликовать событие запроса токена',
  FILE_UPLOAD_TO_SIGN_ERROR: 'Не удалось загрузить файл на подпись',
  SIGN_FILE_EVENT_FAILED: 'Не удалось отправить событие на подписание файла',

  // License
  PROLONG_LICENSE_EVENT_FAILED: 'Не удалось отправить событие продления лицензии',

  // Verification
  VERIFY_SIGNATURE_EVENT_FAILED: 'Не удалось отправить событие проверки подписи',

  // saveAbonentCerts
  REGISTER_REQUEST_NOT_FOUND: 'Не найден родительский запрос на регистрацию абонента',
  ABONENT_ID_KEY_MISSING: 'Не найден ключ "ИдАбонента"',
  PERSON_LOAD_FAILED: 'Не удалось загрузить связанное физическое лицо',
  EP_HOLDERS_KEY_MISSING: 'Не найден ключ "ВладельцыЭП"',
  EP_HOLDERS_EMPTY: 'Пустой список владельцев ЭП',
};

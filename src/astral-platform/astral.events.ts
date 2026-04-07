// https://platform.astral.ru/service/signingDocumentsUSig?tab=2&dataIndex=0

export const astralPlatformEvents = {
  usig: {
    reg: {
      // Регистрация абонента и выпуск УНЭП
      request: 'usig.reg.request',

      // Ответ на запрос о выпуске УНЭП
      response: 'usig.reg.response',

      edit: {
        // Изменение реквизитов абонента с возможностью продления тарифа
        request: 'usig.reg.edit.request',

        // Результат по изменению данных абонента
        response: 'usig.reg.edit.response',
      },

      epgu: {
        // Уведомление о передаче запроса на идентификацию и подтверждение заявления в ЕПГУ
        notify: 'usig.reg.epgu.notify',
      },
    },

    send: {
      docs: {
        // Событие по досылу документов
        request: 'usig.send.docs.request',

        // Результат досыла документов
        response: 'usig.send.docs.response',
      },

      receipt: {
        // Структура события по отправке подписанной печатной формы выпущенного сертификата
        request: 'usig.send.receipt.request',

        // Структура события с результатом отправки подписанной печатной формы выпущенного сертификата
        response: 'usig.send.receipt.response',
      },
    },

    notify: {
      check: {
        // Уведомление об успешно пройденных проверках
        success: 'usig.notify.check.success',

        // Уведомление о непройденных проверках
        failure: 'usig.notify.check.failure',
      },

      // Уведомление о завершении документооборота в процессе обработки заявки на регистрацию/изменение
      complete: 'usig.notify.complete',

      // Уведомление о блокировке
      blocked: 'usig.notify.blocked',
    },

    cert: {
      list: {
        // Запрос списка сертификатов пользователя
        request: 'usig.cert.list.request',

        // Ответ на запрос списка сертификатов пользователя
        response: 'usig.cert.list.response',
      },
    },

    access: {
      code: {
        // Запрос на присоединение сертификата
        request: 'usig.access.code.request',

        // Уведомление об отправке кода доступа к сертификату
        notify: 'usig.access.code.notify',
      },
    },

    set: {
      cert: {
        access: {
          // Запрос на присоединение сертификата
          request: 'usig.set.cert.access.request',

          // Уведомление об успешном присоединении сертификата
          response: 'usig.set.cert.access.response',
        },
      },
    },

    token: {
      // Запрос на получение нового токена для криптоопераций
      request: 'usig.token.request',

      // Ответ с новым токеном для криптоопераций
      response: 'usig.token.response',

      activate: {
        // Запрос на активацию токена
        request: 'usig.token.activate.request',

        // Подтверждение активации токена
        response: 'usig.token.activate.response',
      },
    },

    sign: {
      file: {
        // Подписание одного документа
        request: 'usig.sign.file.request',

        // Ответ на подписание одного документа
        response: 'usig.sign.file.response',
      },

      hash: {
        // Подписание хэш-суммы документа
        request: 'usig.sign.hash.request',

        // Ответ на подписание хэш-суммы документа
        response: 'usig.sign.hash.response',
      },
    },

    verify: {
      // Проверка подписи
      request: 'usig.verify.request',

      // Ответ на проверку подписи
      response: 'usig.verify.response',
    },
  },

  client: {
    // Ошибка со стороны клиента
    error: 'client.error',
  },

  server: {
    // Ошибка сервера
    error: 'server.error',
  },
} as const;

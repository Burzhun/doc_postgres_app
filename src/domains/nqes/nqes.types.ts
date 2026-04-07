export type RegisterAbonentResponsePayload = {
  ИдАбонента: string;
  ДатаОкончанияЛицензии: string;
  ВладельцыЭП: Record<
    string,
    {
      ФИО: { Имя: string; Фамилия: string; Отчество?: string };
      Сертификат: {
        ИдСертификата: string;
        Отпечаток: string;
        ДатаНачала: Date;
        ДатаОкончания: Date;
        ИдКлючаСубъекта: string;
        Файл: string;
        ФайлПечатнойФормы: string;
      };
      ТребуетсяОтправкаПечатнойФормы: boolean;
    }
  >;
};

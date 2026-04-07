import { BadRequestException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import { astralPlatformEvents } from '../../../astral-platform/astral.events';
import { EventToPublish } from '../../../astral-platform/generated/data-contracts';
import { beautifySnils, getFullName } from '../../../shared/lib/person';
import { Gender } from '../../people/people.constants';
import { NqesIssueIdentificationType } from '../entities/nqes-register-request.entity';

type PersonData = {
  gender: Gender | null;
  snils: string;
  issueDate: Date | null;
  issuer: string;
  birthDate: Date | null;
  departmentCode: string;
  passportSeries: string;
  passportNumber: string;
  lastName: string;
  firstName: string;
  patronymic: string | null;
  phoneNumber: string | null;
  email: string | null;
  inn: string;
  birthPlace: string;
};

type RegisterAbonentEventParams = {
  person: PersonData;
  issueType: NqesIssueIdentificationType;
  passportScanFileId: string;
  issueApplicationFileId: string;
  consentPdnFileId: string;
  manualCheck?: boolean;
};

export class RegisterAbonentEvent implements EventToPublish {
  code = astralPlatformEvents.usig.reg.request;
  consumer = ['usig'];
  data: Record<string, any> = {};

  constructor(params: RegisterAbonentEventParams) {
    const {
      person,
      issueType,
      passportScanFileId,
      issueApplicationFileId,
      consentPdnFileId,
      manualCheck = false,
    } = params;
    const fullName = getFullName(person);
    const gender = person.gender ? (person.gender === Gender.MALE ? 'М' : 'Ж') : 'М';

    if (!person.snils) throw new BadRequestException('Не удалось создать событие. Не указан снилс');
    if (person.snils.length === 11) {
      // пришел в формате xxxxxxxxxxx
      // нужно отправить в формате xxx-xxx-xxx xx
      try {
        person.snils = beautifySnils(person.snils);
      } catch {
        console.error(`Не удалось преобразовать СНИЛС: ${person.snils}`);
      }
    }

    if (!person.issueDate)
      throw new BadRequestException(
        'Не удалось создать событие. Не определена дата выдачи паспорта.',
      );

    if (!person.birthDate)
      throw new BadRequestException('Не удалось создать событие. Не определена дата рождения.');

    if (!person.departmentCode)
      throw new BadRequestException('Не удалось создать событие. Не указан код подразделения');

    this.data = {
      ['Абонент']: {
        ['ИНН']: person.inn,
        ['Тип']: 'ФЛ',
        ['НаименованиеКраткое']: fullName,
        ['Телефон']: person.phoneNumber,
        ['Почта']: person.email,
      },
      ['ВладельцыЭП']: [
        {
          ['ИдВладельцаЭП']: randomUUID(),
          ['Идентификация']: issueType,
          ['Телефон']: person.phoneNumber,
          ['Почта']: person.email,
          ['ФИО']: {
            ['Фамилия']: person.lastName,
            ['Имя']: person.firstName,
            ['Отчество']: person.patronymic,
          },
          ['СНИЛС']: person.snils,
          ['Пол']: gender,
          ['Паспорт']: {
            ['Гражданство']: 'RUS',
            ['Серия']: person.passportSeries,
            ['Номер']: person.passportNumber,
            ['КодПодразделения']:
              person.departmentCode.slice(0, 3) + '-' + person.departmentCode.slice(3),
            ['ДатаВыдачи']: person.issueDate,
            ['КемВыдан']: person.issuer,
            ['ДатаРождения']: person.birthDate,
            ['МестоРождения']: person.birthPlace,
          },
          ['Документы']: [
            {
              ['Тип']: 'УдостоверениеЛичности',
              ['Файлы']: [passportScanFileId],
            },
            {
              ['Тип']: 'Заявление',
              ['Файлы']: [issueApplicationFileId],
            },
            {
              ['Тип']: 'СогласиеНаОбработкуПДн',
              ['Файлы']: [consentPdnFileId],
            },
          ],
        },
      ],
    };

    if (manualCheck) {
      this.data['ОбработатьВручную'] = true;
    }
  }
}

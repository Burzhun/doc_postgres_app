import { astralPlatformEvents } from '../../../astral-platform/astral.events';
import { EventToPublish } from '../../../astral-platform/generated/data-contracts';
import { NqesCertificateEntity } from '../entities/nqes-certificate.entity';

export enum SendDocsEventType {
  PASSPORT = 'УдостоверениеЛичности',
  APPLICATION = 'Заявление',
  CERTIFICATE_PRINT_FORM = 'Расписка',
}

export class SendDocsEvent implements EventToPublish {
  code = astralPlatformEvents.usig.send.docs.request;
  consumer = ['usig'];
  parent: string;
  data: Record<string, any> = {};

  constructor(type: SendDocsEventType, cert: NqesCertificateEntity, astralFileId: string) {
    this.parent = cert.issueRequestEventId;

    this.data['ВладельцыЭП'] = {
      [cert.holderId]: [{ ['Тип']: type, ['Файлы']: [astralFileId] }],
    };
  }
}

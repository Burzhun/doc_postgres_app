import { astralPlatformEvents } from '../../../astral-platform/astral.events';
import { EventData, EventToPublish } from '../../../astral-platform/generated/data-contracts';
import { NotificationChannel } from '../../../shared/lib/notification-channel';

type RequestTokenSmsPayload = {
  notificationChannel: NotificationChannel.SMS;
};

type RequestTokenEmailPayload = {
  notificationChannel: NotificationChannel.EMAIL;
  email: string;
};

type RequestTokenPayload = {
  certificateId: string;
  lifetime: number;
  maxOperations: number;
} & (RequestTokenEmailPayload | RequestTokenSmsPayload);

export class RequestTokenEvent implements EventToPublish {
  code = astralPlatformEvents.usig.token.request;
  consumer = ['usig'];
  data: EventData;

  constructor(payload: RequestTokenPayload) {
    this.data = {
      ['ИдСертификата']: payload.certificateId,
      ['МаксОпераций']: payload.maxOperations,
      ['ВремяЖизни']: payload.lifetime,
    };

    if (payload.notificationChannel === NotificationChannel.EMAIL) {
      this.data['СпособДоставкиКода'] = 'Почта';
      this.data['Почта'] = payload.email;
    } else {
      this.data['СпособДоставкиКода'] = 'СМС';
    }
  }
}

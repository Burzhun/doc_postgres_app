import { astralPlatformEvents } from '../../../astral-platform/astral.events';
import { EventToPublish } from '../../../astral-platform/generated/data-contracts';

export class VerifySignatureEvent implements EventToPublish {
  code = astralPlatformEvents.usig.verify.request;
  consumer = ['usig'];
  data: Record<string, any>;

  constructor(payload: { signatureFileId: string; documentFileId: string }) {
    this.data = {
      ['ФайлДокумента']: payload.documentFileId,
      ['ФайлПодписи']: payload.signatureFileId,
    };
  }
}

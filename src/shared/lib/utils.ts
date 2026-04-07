import { ParticipantStageSigningType } from '../../domains/routes/entities/participant.entity';
import {
  StageActionType,
  StageSigningType,
} from '../../domains/routes-templates/entities/stage-template.entity';

export const beautifyThumbprint = (t: string) => {
  let result = '';

  t.split('').forEach((ch, idx) => {
    if (idx !== 0 && idx % 2 === 0) {
      result += ' ';
    }

    result += ch;
  });

  return result;
};

const signTypeNames = {
  [StageSigningType.QES]: 'УКЭП',
  [StageSigningType.SES]: 'ПЭП',
  [StageSigningType.CLOUD_NQES]: 'УНЭП',
};

export const getStageName = (
  actionType: StageActionType,
  signingType: ParticipantStageSigningType | null,
  isDocument: boolean,
) => {
  switch (actionType) {
    case StageActionType.APPROVING: {
      return isDocument ? 'Документ согласован' : 'Заявление согласовано';
    }
    case StageActionType.PROCESSING: {
      return isDocument ? 'Документ обработан' : 'Заявление обработано';
    }
    case StageActionType.RECEIVING: {
      return isDocument ? 'Документ обработан' : 'Заявление обработано';
    }
    case StageActionType.REVIEW: {
      return isDocument
        ? 'Пользователь ознакомлен с документом'
        : 'Пользователь ознакомлен с заявлением';
    }
    case StageActionType.SIGNING: {
      const signType = signingType ? signTypeNames[signingType] : '';
      return (isDocument ? 'Документ подписан ' : 'Заявление подписано ') + signType;
    }
  }
};

export const formatDepartmentCode = (code: string) => {
  if (code.length === 6) {
    return code.substring(0, 3) + '-' + code.substring(3, 6);
  }
  return code;
};

export const generateUserPassword = () => {
  let result = '';
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const charactersLength = characters.length;
  result += characters.slice(0, 26)[Math.floor(Math.random() * 26)];
  result += characters.slice(26, 52)[Math.floor(Math.random() * 26)];
  result += characters.slice(52, 62)[Math.floor(Math.random() * 10)];
  for (let i = 0; i < 7; i++) {
    result += characters.charAt(Math.floor(Math.random() * charactersLength));
  }
  return result;
};

export const getFormDataFilename = (data: string) => {
  const fileName = new TextDecoder('utf-8').decode(
    new Uint8Array(Array.prototype.map.call(data, (c: string) => c.charCodeAt(0))),
  );
  return fileName;
};

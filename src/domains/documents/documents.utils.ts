import { FindManyOptions, FindOneOptions, In } from 'typeorm';

import {
  ParticipantEntity,
  ParticipantStageSigningType,
} from '../routes/entities/participant.entity';
import { StageActionType } from '../routes-templates/entities/stage-template.entity';

import { DocumentEntity } from './entities/document.entity';
import { DocumentsGroupEntity } from './entities/documents-group.entity';

export const fullDocumentRelations: FindOneOptions<DocumentEntity>['relations'] = {
  creator: { employees: { position: true } },
  responsible: { employees: { position: true } },
  documentType: { mintrudDocumentType: true },
  organization: true,
  originalFile: true,
  printFormFile: true,
  comments: { person: true },
  annuledDocument: {
    documentType: true,
  },
  annulingDocument: {
    documentType: true,
  },
  route: {
    stages: {
      participants: {
        user: {
          person: {
            employees: {
              position: true,
            },
          },
          hiringCandidate: true,
        },
      },
    },
  },
  reviews: {
    sesSignature: true,
    user: {
      person: {
        employees: {
          position: true,
        },
      },
    },
  },
};

export const getFindOneDocumentOptions = (
  spaceId: string,
  id: string,
): FindOneOptions<DocumentEntity> => ({
  where: { id, spaceId },
  relations: fullDocumentRelations,
  order: { route: { stages: { order: 'ASC' } } },
});

export const getFindManyDocumentsOptions = (
  spaceId: string,
  ids: string[],
): FindManyOptions<DocumentEntity> => ({
  where: { id: In(ids), spaceId },
  relations: fullDocumentRelations,
  order: { route: { stages: { order: 'ASC' } } },
});

export const getDocumentSignedUsers = (document: DocumentEntity) => {
  if (!document || !document.flowStartedAt || document.rejectedAt || !document.flowCompletedAt) {
    return [];
  }

  const signedUsers: ParticipantEntity[] = [];
  document.route?.stages?.find((stage) => {
    if (stage.actionType === StageActionType.SIGNING) {
      stage.participants.forEach((p) => {
        if (
          p.signingType === ParticipantStageSigningType.CLOUD_NQES ||
          p.signingType === ParticipantStageSigningType.QES
        ) {
          if (p.signedAt) {
            if (p.signingType === ParticipantStageSigningType.QES) {
              const i = signedUsers.findIndex((user) => user.id === p.id);
              if (i > -1) {
                if (signedUsers[i].signingType === ParticipantStageSigningType.CLOUD_NQES)
                  signedUsers[i] = p;
              } else {
                signedUsers.push(p);
              }
            } else {
              signedUsers.push(p);
            }
          }
        }
      });
    }
  });
  return signedUsers;
};
export const getFindOneDocumentsGroupOptions = (
  spaceId: string,
  id: string,
): FindOneOptions<DocumentsGroupEntity> => ({
  where: { id, spaceId },
  relations: {
    organization: true,
    documents: {
      documentType: true,
    },
  },
  select: {
    organization: {
      id: true,
      shortName: true,
    },
    documents: {
      id: true,
      number: true,
      status: true,
      date: true,
      documentType: {
        id: true,
        name: true,
      },
    },
  },
  order: { date: 'DESC', createdAt: 'DESC' },
});

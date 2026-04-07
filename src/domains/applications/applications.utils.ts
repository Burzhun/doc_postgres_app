import { FindManyOptions, FindOneOptions, In } from 'typeorm';

import { ApplicationEntity } from './entities/application.entity';

export const fullApplicationRelations: FindOneOptions<ApplicationEntity>['relations'] = {
  applicationType: { mintrudDocumentType: true },
  employee: {
    person: {
      employees: { position: true, organization: true, department: true },
    },
    organization: true,
  },
  file: true,
  printFormFile: true,
  attachments: true,
  comments: { person: true },
  route: {
    stages: {
      participants: {
        user: {
          person: {
            employees: {
              position: true,
            },
          },
        },
      },
    },
  },
};

export const getFindOneApplicationOptions = (
  spaceId: string,
  id: string,
): FindOneOptions<ApplicationEntity> => ({
  where: { spaceId, id },
  relations: fullApplicationRelations,
  order: { route: { stages: { order: 'ASC' } } },
});

export const getFindManyApplicationsOptions = (
  spaceId: string,
  ids: string[],
): FindManyOptions<ApplicationEntity> => ({
  where: { id: In(ids), spaceId },
  relations: fullApplicationRelations,
  order: { route: { stages: { order: 'ASC' } } },
});

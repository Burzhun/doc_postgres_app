import { FindManyOptions, FindOneOptions, In } from 'typeorm';

import { StatementEntity } from './entities/statement.entity';

export const fullStatementRelations: FindOneOptions<StatementEntity>['relations'] = {
  type: {
    mintrudDocumentType: true,
  },
  employee: {
    person: {
      employees: { position: true, organization: true, department: true },
    },
    position: true,
    organization: true,
  },
  person: true,
  organization: true,
  responsiblePerson: true,
  signerPerson: true,
  request: {
    file: true,
    printFormFile: true,
  },
  answer: {
    file: true,
    printFormFile: true,
  },
};

export const getFindOneStatementOptions = (
  spaceId: string,
  id: string,
): FindOneOptions<StatementEntity> => ({
  where: { spaceId, id },
  relations: fullStatementRelations,
});

export const getFindManyStatementsOptions = (
  spaceId: string,
  ids: string[],
): FindManyOptions<StatementEntity> => ({
  where: { id: In(ids), spaceId },
  relations: fullStatementRelations,
});

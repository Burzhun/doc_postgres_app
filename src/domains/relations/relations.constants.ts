import { ApplicationEntity } from '../applications/entities/application.entity';
import { DocumentEntity } from '../documents/entities/document.entity';
import { StatementEntity } from '../statements/entities/statement.entity';

import { RelationEntity } from './entities/relations.entity';

export enum RelationType {
  DOCUMENT = 'document',
  APPLICATION = 'application',
  STATEMENT = 'statement',
}

export type RelationExtendedType = RelationEntity & {
  document?: DocumentEntity[];
  application?: ApplicationEntity[];
  statement?: StatementEntity[];

  documentSource?: DocumentEntity[];
  applicationSource?: ApplicationEntity[];
  statementSource?: StatementEntity[];
};

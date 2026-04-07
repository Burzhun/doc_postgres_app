import { ApplicationEntity } from '../applications/entities/application.entity';
import { DocumentEntity } from '../documents/entities/document.entity';
import { StatementEntity } from '../statements/entities/statement.entity';

import { RelationType } from './relations.constants';

export type RelationFieldType = {
  type: RelationType;
  document?: DocumentEntity;
  application?: ApplicationEntity;
  statement?: StatementEntity;
};

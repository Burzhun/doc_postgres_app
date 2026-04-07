import { ApplicationEntity } from 'src/domains/applications/entities/application.entity';
import { DocumentEntity } from 'src/domains/documents/entities/document.entity';
import { StatementEntity } from 'src/domains/statements/entities/statement.entity';

export const isDocumentEntity = (
  e: DocumentEntity | ApplicationEntity | StatementEntity,
): e is DocumentEntity => {
  return 'creatorId' in e;
};

export const isApplicationEntity = (
  e: DocumentEntity | ApplicationEntity,
): e is ApplicationEntity => {
  return 'employeeId' in e;
};

export const isStatementEntity = (
  e: DocumentEntity | ApplicationEntity | StatementEntity,
): e is StatementEntity => {
  return 'typeId' in e;
};

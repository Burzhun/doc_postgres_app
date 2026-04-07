import { Column, Entity, OneToMany } from 'typeorm';

import { BaseDbEntity } from '../../../shared/db/base.entity';
import { ApplicationTypeEntity } from '../../applications-types/entities/application-type.entity';
import { DocumentTypeEntity } from '../../documents-types/entities/document-type.entity';
import { StatementTypeEntity } from '../../statements-types/entities/statement-type.entity';

@Entity({ name: 'mintrud_documents_types' })
export class MintrudDocumentTypeEntity extends BaseDbEntity {
  @Column({ type: 'text', nullable: false })
  name: string;

  @Column({ type: 'varchar', length: 7, nullable: false, unique: true })
  code: string;

  @Column({ name: 'signing_by_employee_ses_enabled', type: 'bool', nullable: false })
  signingByEmployeeSesEnabled: boolean;

  @Column({ name: 'substitutor_creation_hint_enabled', type: 'bool', nullable: false })
  substitutorCreationHintEnabled: boolean;

  @OneToMany(() => DocumentTypeEntity, (t) => t.mintrudDocumentType)
  documentsTypes: DocumentTypeEntity[];

  @OneToMany(() => ApplicationTypeEntity, (t) => t.mintrudDocumentType)
  applicationsTypes: ApplicationTypeEntity[];

  @OneToMany(() => StatementTypeEntity, (t) => t.mintrudDocumentType)
  statementTypes: StatementTypeEntity[];
}

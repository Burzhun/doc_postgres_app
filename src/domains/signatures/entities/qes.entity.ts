import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  RelationId,
} from 'typeorm';

import { FileEntity } from '../../../files/entities/file.entity';
import { ApplicationEntity } from '../../applications/entities/application.entity';
import { DocumentEntity } from '../../documents/entities/document.entity';
import { PersonEntity } from '../../people/entities/person.entity';
import { PoaEntity } from '../../poas/entities/poa.entity';
import { StatementEntity } from '../../statements/entities/statement.entity';
import { UserEntity } from '../../users/entities/user.entity';

@Entity('qes_signatures')
export class QesEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 250, nullable: false })
  thumbprint: string;

  @Column({ name: 'document_id', type: 'uuid', nullable: true })
  @RelationId((s: QesEntity) => s.document)
  documentId: string | null;

  @ManyToOne(() => DocumentEntity, (d) => d.qesSignatures)
  @JoinColumn({ name: 'document_id', foreignKeyConstraintName: 'qes_document' })
  document?: DocumentEntity | null;

  @Column({ name: 'application_id', type: 'uuid', nullable: true })
  @RelationId((s: QesEntity) => s.application)
  applicationId: string | null;

  @ManyToOne(() => ApplicationEntity, (a) => a.qesSignatures)
  @JoinColumn({ name: 'application_id', foreignKeyConstraintName: 'qes_application' })
  application?: ApplicationEntity | null;

  @Column({ name: 'statement_id', type: 'uuid', nullable: true })
  @RelationId((e: QesEntity) => e.statement)
  statementId: string | null;

  @ManyToOne(() => StatementEntity, (e) => e.nqesSignatures)
  @JoinColumn({ name: 'statement_id', foreignKeyConstraintName: 'qes_statement' })
  statement?: StatementEntity | null;

  @Column({ name: 'person_id', type: 'uuid', nullable: false })
  @RelationId((s: QesEntity) => s.person)
  personId: string;

  @ManyToOne(() => PersonEntity)
  @JoinColumn({ name: 'person_id', foreignKeyConstraintName: 'qes_person' })
  person?: PersonEntity;

  @Column({ name: 'user_id', type: 'uuid', nullable: false })
  @RelationId((s: QesEntity) => s.user)
  userId: string;

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'qes_user' })
  user?: UserEntity;

  @Column({ type: 'text', nullable: false })
  issuer: string;

  @Column({ type: 'text', nullable: false })
  subject: string;

  @Column({ name: 'valid_from', type: 'timestamp', nullable: false })
  validFrom: Date;

  @Column({ name: 'valid_to', type: 'timestamp', nullable: false })
  validTo: Date;

  @Column({ name: 'signed_file_id', type: 'uuid', nullable: false })
  @RelationId((q: QesEntity) => q.signedFile)
  signedFileId: string;

  @ManyToOne(() => FileEntity)
  @JoinColumn({ name: 'signed_file_id', foreignKeyConstraintName: 'qes_signed_file' })
  signedFile?: FileEntity;

  @Column({ name: 'signature_file_id', type: 'uuid', nullable: false })
  @RelationId((q: QesEntity) => q.signatureFile)
  signatureFileId: string;

  @OneToOne(() => FileEntity)
  @JoinColumn({ name: 'signature_file_id', foreignKeyConstraintName: 'qes_signature_file' })
  signatureFile?: FileEntity;

  @Column({ name: 'poa_id', type: 'uuid', nullable: true })
  @RelationId((e: QesEntity) => e.poa)
  poaId: string | null;

  @ManyToOne(() => PoaEntity, (e) => e.qesSignatures)
  @JoinColumn({ name: 'poa_id', foreignKeyConstraintName: 'qes_poa' })
  poa?: PoaEntity | null;

  @Column({ type: 'timestamp', name: 'signed_at', nullable: false })
  signedAt: Date;
}

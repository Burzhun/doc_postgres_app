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
import { CandidateEntity } from '../../hiring/process/entities/candidate.entity';
import { PersonEntity } from '../../people/entities/person.entity';
import { StatementEntity } from '../../statements/entities/statement.entity';
import { UserEntity } from '../../users/entities/user.entity';

import { NqesSignProcessEntity } from './nqes-sign-process.entity';

@Entity('nqes_signatures')
export class NqesSignatureEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 250, nullable: false })
  thumbprint: string;

  @Column({ name: 'document_id', type: 'uuid', nullable: true })
  @RelationId((e: NqesSignatureEntity) => e.document)
  documentId: string | null;

  @ManyToOne(() => DocumentEntity, (d) => d.nqesSignatures)
  @JoinColumn({ name: 'document_id', foreignKeyConstraintName: 'nqes_document' })
  document?: DocumentEntity | null;

  @Column({ name: 'application_id', type: 'uuid', nullable: true })
  @RelationId((e: NqesSignatureEntity) => e.application)
  applicationId: string | null;

  @ManyToOne(() => ApplicationEntity, (a) => a.nqesSignatures)
  @JoinColumn({ name: 'application_id', foreignKeyConstraintName: 'nqes_application' })
  application?: ApplicationEntity | null;

  @Column({ name: 'statement_id', type: 'uuid', nullable: true })
  @RelationId((e: NqesSignProcessEntity) => e.statement)
  statementId: string | null;

  @ManyToOne(() => StatementEntity, (e) => e.nqesSignatures)
  @JoinColumn({ name: 'statement_id', foreignKeyConstraintName: 'nqes_sign_process_statement' })
  statement?: StatementEntity | null;

  @Column({ name: 'person_id', type: 'uuid', nullable: true })
  @RelationId((e: NqesSignatureEntity) => e.person)
  personId: string | null;

  @ManyToOne(() => PersonEntity)
  @JoinColumn({ name: 'person_id', foreignKeyConstraintName: 'nqes_person' })
  person?: PersonEntity | null;

  @Column({ name: 'candidate_id', type: 'uuid', nullable: true })
  @RelationId((s: NqesSignatureEntity) => s.hiringCandidate)
  hiringCandidateId: string | null;

  @ManyToOne(() => CandidateEntity)
  @JoinColumn({ name: 'candidate_id', foreignKeyConstraintName: 'nqes_candidate' })
  hiringCandidate?: CandidateEntity | null;

  @Column({ name: 'user_id', type: 'uuid', nullable: false })
  @RelationId((s: NqesSignatureEntity) => s.user)
  userId: string;

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'nqes_user' })
  user?: UserEntity;

  @Column({ name: 'valid_from', type: 'timestamp', nullable: false })
  validFrom: Date;

  @Column({ name: 'valid_to', type: 'timestamp', nullable: false })
  validTo: Date;

  @Column({ name: 'signed_file_id', type: 'uuid', nullable: false })
  @RelationId((q: NqesSignatureEntity) => q.signedFile)
  signedFileId: string;

  @ManyToOne(() => FileEntity)
  @JoinColumn({ name: 'signed_file_id', foreignKeyConstraintName: 'nqes_signed_file' })
  signedFile?: FileEntity;

  @Column({ name: 'signature_file_id', type: 'uuid', nullable: false })
  @RelationId((q: NqesSignatureEntity) => q.signatureFile)
  signatureFileId: string;

  @OneToOne(() => FileEntity)
  @JoinColumn({ name: 'signature_file_id', foreignKeyConstraintName: 'nqes_signature_file' })
  signatureFile?: FileEntity;

  @Column({ type: 'timestamp', name: 'signed_at', nullable: false })
  signedAt: Date;
}

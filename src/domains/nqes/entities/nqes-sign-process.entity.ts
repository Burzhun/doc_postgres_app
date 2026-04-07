import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, RelationId } from 'typeorm';

import { FileEntity } from '../../../files/entities/file.entity';
import { ApplicationEntity } from '../../applications/entities/application.entity';
import { DocumentEntity } from '../../documents/entities/document.entity';
import { SpaceEntity } from '../../spaces/entities/space.entity';
import { StatementEntity } from '../../statements/entities/statement.entity';

import { NqesCertificateEntity } from './nqes-certificate.entity';

export enum NqesSignProcessStatus {
  REQUESTING_TOKEN = 'REQUESTING_TOKEN',
  TOKEN_RECEIVED = 'TOKEN_RECEIVED',
  ACTIVATING_TOKEN = 'ACTIVATING_TOKEN',
  ACTIVATING_TOKEN_ERROR = 'ACTIVATING_TOKEN_ERROR',
  SIGNING_FILE = 'SIGNING_FILE',
  SIGN_FILE_ERROR = 'SIGN_FILE_ERROR',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR',
}

@Entity('nqes_sign_processes')
export class NqesSignProcessEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'space_id', type: 'uuid', nullable: false })
  @RelationId((e: NqesSignProcessEntity) => e.space)
  spaceId: string;

  @Column({ name: 'document_id', type: 'uuid', nullable: true })
  @RelationId((e: NqesSignProcessEntity) => e.document)
  documentId: string | null;

  @ManyToOne(() => DocumentEntity, (e) => e.nqesSignProcesses)
  @JoinColumn({ name: 'document_id', foreignKeyConstraintName: 'nqes_sign_process_document' })
  document?: DocumentEntity | null;

  @Column({ name: 'application_id', type: 'uuid', nullable: true })
  @RelationId((e: NqesSignProcessEntity) => e.application)
  applicationId: string | null;

  @ManyToOne(() => ApplicationEntity, (e) => e.nqesSignProcesses)
  @JoinColumn({ name: 'application_id', foreignKeyConstraintName: 'nqes_sign_process_application' })
  application?: ApplicationEntity | null;

  @Column({ name: 'statement_id', type: 'uuid', nullable: true })
  @RelationId((e: NqesSignProcessEntity) => e.statement)
  statementId: string | null;

  @ManyToOne(() => StatementEntity, (e) => e.nqesSignProcesses)
  @JoinColumn({ name: 'statement_id', foreignKeyConstraintName: 'nqes_sign_process_statement' })
  statement?: StatementEntity | null;

  @JoinColumn({ name: 'space_id', foreignKeyConstraintName: 'nqes_sign_process_space' })
  @ManyToOne(() => SpaceEntity, (e) => e.nqesSignProcesses)
  space?: SpaceEntity;

  @Column({ name: 'certificate_id', type: 'uuid', nullable: false })
  @RelationId((e: NqesSignProcessEntity) => e.certificate)
  certificateId: string;

  @ManyToOne(() => NqesCertificateEntity, (e) => e.signProcesses)
  @JoinColumn({ name: 'certificate_id', foreignKeyConstraintName: 'nqes_sign_process_certificate' })
  certificate?: NqesCertificateEntity;

  @Column({ type: 'enum', enum: NqesSignProcessStatus, nullable: false })
  status: NqesSignProcessStatus;

  @Column({ name: 'get_token_request_id', type: 'uuid', nullable: false })
  getTokenRequestId: string;

  @Column({ name: 'get_token_response_id', type: 'uuid', nullable: true })
  getTokenResponseId: string | null;

  @Column({ name: 'activate_token_request_id', type: 'uuid', nullable: true })
  activateTokenRequestId: string | null;

  @Column({ name: 'activate_token_response_id', type: 'uuid', nullable: true })
  activateTokenResponseId: string | null;

  @Column({ name: 'sign_file_request_id', type: 'uuid', nullable: true })
  signFileRequestId: string | null;

  @Column({ name: 'sign_file_response_id', type: 'uuid', nullable: true })
  signFileResponseId: string | null;

  @Column({ name: 'signing_file_id', type: 'uuid', nullable: true })
  @RelationId((e: NqesSignProcessEntity) => e.signingFile)
  signingFileId: string | null;

  @JoinColumn({
    name: 'signing_file_id',
    foreignKeyConstraintName: 'nqes_sign_process_signing_file',
  })
  @ManyToOne(() => FileEntity)
  signingFile?: FileEntity | null;

  @Column({ name: 'astral_signature_file_id', type: 'uuid', nullable: true })
  astralSignatureFileId: string | null;

  @Column({ type: 'varchar', nullable: true })
  token: string | null;

  @Column({ type: 'varchar', nullable: true })
  error: string | null;
}

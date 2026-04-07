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
import { HiringProcessRegulationEntity } from '../../hiring/process/entities/hiring-process-regulation.entity';
import { PersonEntity } from '../../people/entities/person.entity';
import { StatementEntity } from '../../statements/entities/statement.entity';
import { UserEntity } from '../../users/entities/user.entity';

@Entity('ses_signatures')
export class SesEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'document_id', type: 'uuid', nullable: true })
  @RelationId((s: SesEntity) => s.document)
  documentId: string | null;

  @ManyToOne(() => DocumentEntity, (d) => d.sesSignatures)
  @JoinColumn({ name: 'document_id', foreignKeyConstraintName: 'ses_document' })
  document?: DocumentEntity | null;

  @Column({ name: 'application_id', type: 'uuid', nullable: true })
  @RelationId((s: SesEntity) => s.application)
  applicationId: string | null;

  @ManyToOne(() => ApplicationEntity, (a) => a.sesSignatures)
  @JoinColumn({ name: 'application_id', foreignKeyConstraintName: 'ses_application' })
  application?: ApplicationEntity | null;

  @Column({ name: 'statement_id', type: 'uuid', nullable: true })
  @RelationId((e: SesEntity) => e.statement)
  statementId: string | null;

  @ManyToOne(() => StatementEntity, (e) => e.nqesSignatures)
  @JoinColumn({ name: 'statement_id', foreignKeyConstraintName: 'ses_statement' })
  statement?: StatementEntity | null;

  @Column({ name: 'person_id', type: 'uuid', nullable: true })
  @RelationId((s: SesEntity) => s.person)
  personId: string | null;

  @ManyToOne(() => PersonEntity)
  @JoinColumn({ name: 'person_id', foreignKeyConstraintName: 'ses_person' })
  person?: PersonEntity | null;

  @Column({ name: 'candidate_id', type: 'uuid', nullable: true })
  @RelationId((s: SesEntity) => s.hiringCandidate)
  hiringCandidateId: string | null;

  @ManyToOne(() => CandidateEntity)
  @JoinColumn({ name: 'candidate_id', foreignKeyConstraintName: 'ses_candidate' })
  hiringCandidate?: CandidateEntity | null;

  @Column({ name: 'user_id', type: 'uuid', nullable: false })
  @RelationId((s: SesEntity) => s.user)
  userId: string;

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'ses_user' })
  user?: UserEntity;

  @Column({ name: 'signed_file_id', type: 'uuid', nullable: false })
  @RelationId((s: SesEntity) => s.signedFile)
  signedFileId: string;

  @ManyToOne(() => FileEntity)
  @JoinColumn({ name: 'signed_file_id', foreignKeyConstraintName: 'ses_signed_file' })
  signedFile?: FileEntity;

  @Column({ type: 'text', nullable: false })
  signature: string;

  @Column({ type: 'timestamp', name: 'signed_at', nullable: false })
  signedAt: Date;

  @OneToOne(() => HiringProcessRegulationEntity, (r) => r.sesSignature, { cascade: true })
  hiringProcessSignature: HiringProcessRegulationEntity;
}

import {
  Column,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  RelationId,
} from 'typeorm';

import { FileEntity } from '../../../files/entities/file.entity';
import { BaseDbEntity } from '../../../shared/db/base.entity';
import { CommentEntity } from '../../comments/entities/comment.entity';
import { DocumentTypeEntity } from '../../documents-types/entities/document-type.entity';
import { HiringProcessEntity } from '../../hiring/process/entities/hiring-process.entity';
import { HiringProcessRegulationEntity } from '../../hiring/process/entities/hiring-process-regulation.entity';
import { NqesSignProcessEntity } from '../../nqes/entities/nqes-sign-process.entity';
import { NqesSignatureEntity } from '../../nqes/entities/nqes-signature.entity';
import { OrganizationEntity } from '../../organizations/entities/organization.entity';
import { PersonEntity } from '../../people/entities/person.entity';
import { RelationFieldType } from '../../relations/relations.types';
import { ReviewEntity } from '../../reviews/entities/review.entity';
import { RouteEntity } from '../../routes/entities/route.entity';
import { QesEntity } from '../../signatures/entities/qes.entity';
import { SesEntity } from '../../signatures/entities/ses.entity';
import { SpaceEntity } from '../../spaces/entities/space.entity';

import { DocumentsGroupEntity } from './documents-group.entity';

export enum DocumentStatus {
  DRAFT = 'draft',
  IN_PROCESS = 'in_process',
  COMPLETED = 'completed',
  REJECTED = 'rejected',
  DELETED = 'deleted',
  ANNULLED = 'annulled',
}

@Entity({ name: 'documents' })
export class DocumentEntity extends BaseDbEntity {
  @Column({ type: 'varchar', length: 255, nullable: true })
  number: string | null;

  @Column({ name: 'external_id', type: 'uuid', nullable: true })
  externalId: string | null;

  @Column({
    type: 'enum',
    enum: DocumentStatus,
    default: DocumentStatus.DRAFT,
  })
  status: DocumentStatus;

  @Column({ type: 'varchar', length: 4000, nullable: true })
  notice: string | null;

  @Column({ type: 'date', nullable: false })
  date: string;

  @ManyToOne(() => DocumentTypeEntity, (t) => t.documents)
  @JoinColumn({ name: 'document_type_id', foreignKeyConstraintName: 'documents_documents_types' })
  documentType: DocumentTypeEntity;

  @Column({ name: 'document_type_id', type: 'uuid', nullable: false })
  @RelationId((d: DocumentEntity) => d.documentType)
  documentTypeId: string;

  @ManyToOne(() => OrganizationEntity, (o) => o.documents)
  @JoinColumn({ name: 'organization_id', foreignKeyConstraintName: 'documents_organizations' })
  organization: OrganizationEntity;

  @Column({ name: 'organization_id', type: 'uuid', nullable: false })
  @RelationId((d: DocumentEntity) => d.organization)
  organizationId: string;

  @ManyToOne(() => PersonEntity, (p) => p.createdDocuments)
  @JoinColumn({ name: 'creator_id', foreignKeyConstraintName: 'documents_creator' })
  creator: PersonEntity;

  @Column({ name: 'creator_id', type: 'uuid', nullable: false })
  @RelationId((d: DocumentEntity) => d.creator)
  creatorId: string;

  @ManyToOne(() => PersonEntity, (p) => p.responsibleDocuments)
  @JoinColumn({ name: 'responsible_id', foreignKeyConstraintName: 'documents_responsible' })
  responsible: PersonEntity | null;

  @Column({ name: 'responsible_id', type: 'uuid', nullable: true })
  @RelationId((d: DocumentEntity) => d.responsible)
  responsibleId: string | null;

  @ManyToOne(() => SpaceEntity, (s) => s.documents)
  @JoinColumn({ name: 'space_id' })
  space: SpaceEntity | undefined;

  @Column({ name: 'space_id', nullable: false, type: 'uuid' })
  @RelationId((o: DocumentEntity) => o.space)
  spaceId: string;

  @OneToOne(() => FileEntity)
  @JoinColumn({ name: 'original_file_id', foreignKeyConstraintName: 'documents_original_file' })
  originalFile: FileEntity;

  @Column({ name: 'original_file_id', type: 'uuid', nullable: false })
  @RelationId((d: DocumentEntity) => d.originalFile)
  originalFileId: string;

  @Column({ name: 'wredc_data_file_id', type: 'uuid', nullable: true })
  @RelationId((d: DocumentEntity) => d.wredcDataFile)
  wredcDataFileId: string | null;

  @OneToOne(() => FileEntity)
  @JoinColumn({ name: 'wredc_data_file_id', foreignKeyConstraintName: 'documents_wredc_data_file' })
  wredcDataFile: FileEntity;

  @OneToOne(() => FileEntity)
  @JoinColumn({ name: 'print_form_file_id', foreignKeyConstraintName: 'documents_print_form_file' })
  printFormFile: FileEntity;

  @Column({ name: 'print_form_file_id', type: 'uuid', nullable: false })
  @RelationId((d: DocumentEntity) => d.printFormFile)
  printFormFileId: string;

  @OneToMany(() => CommentEntity, (c) => c.document)
  comments: CommentEntity[];

  commentsCount?: number;

  @Column({ name: 'flow_started_at', type: 'timestamp', nullable: true })
  flowStartedAt: Date | null;

  @Column({ name: 'rejected_at', type: 'timestamp', nullable: true })
  rejectedAt: Date | null;

  @Column({ name: 'reject_reason', type: 'text', nullable: true })
  rejectReason: string | null;

  @Column({ name: 'flow_completed_at', type: 'timestamp', nullable: true })
  flowCompletedAt: Date | null;

  @Column({ name: 'annuling_document_id', type: 'uuid', nullable: true })
  @RelationId((e: DocumentEntity) => e.annulingDocument)
  annulingDocumentId: string | null;

  @OneToOne(() => DocumentEntity)
  @JoinColumn({ name: 'annuling_document_id' })
  annulingDocument?: DocumentEntity | null;

  @Column({ name: 'annuled_document_id', type: 'uuid', nullable: true })
  @RelationId((e: DocumentEntity) => e.annuledDocument)
  annuledDocumentId: string | null;

  @OneToOne(() => DocumentEntity, (document) => document.annuledDocument)
  @JoinColumn({ name: 'annuled_document_id' })
  annuledDocument?: DocumentEntity | null;

  @Column({ type: 'varchar', length: 4000, nullable: true })
  annulingReason: string | null;

  @Column({ name: 'group_id', type: 'uuid', nullable: true })
  @RelationId((e: DocumentEntity) => e.group)
  groupId: string;

  @ManyToOne(() => DocumentsGroupEntity, (e) => e.documents)
  @JoinColumn({ name: 'group_id', foreignKeyConstraintName: 'documents_group' })
  group?: DocumentsGroupEntity;

  @OneToOne(() => RouteEntity, (r) => r.document, { cascade: true })
  route?: RouteEntity;

  @OneToMany(() => QesEntity, (q) => q.document)
  qesSignatures?: QesEntity[];

  @OneToMany(() => NqesSignatureEntity, (e) => e.document)
  nqesSignatures?: NqesSignatureEntity[];

  @OneToMany(() => SesEntity, (s) => s.document)
  sesSignatures?: SesEntity[];

  @OneToMany(() => ReviewEntity, (s) => s.document)
  reviews?: ReviewEntity[];

  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt: Date | null;

  @OneToMany(() => NqesSignProcessEntity, (e) => e.document)
  nqesSignProcesses?: NqesSignProcessEntity[];

  @OneToMany(() => HiringProcessRegulationEntity, (r) => r.document, { cascade: true })
  hiringProcessSignatures: HiringProcessRegulationEntity;

  @Column({ name: 'hiring_process_id', type: 'uuid', nullable: true })
  @RelationId((e: DocumentEntity) => e.hiringProcess)
  hiringProcessId: string | null;

  @ManyToOne(() => HiringProcessEntity)
  @JoinColumn({ name: 'hiring_process_id', foreignKeyConstraintName: 'documents_hiring_process' })
  hiringProcess?: HiringProcessEntity | null;

  related?: RelationFieldType[];
}

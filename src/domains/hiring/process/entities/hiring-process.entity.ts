import {
  Column,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToMany,
  OneToOne,
  RelationId,
} from 'typeorm';

import { FileEntity } from '../../../../files/entities/file.entity';
import { BaseDbEntity } from '../../../../shared/db/base.entity';
import { DepartmentEntity } from '../../../departments/entities/department.entity';
import { DocumentEntity } from '../../../documents/entities/document.entity';
import { DocumentsGroupEntity } from '../../../documents/entities/documents-group.entity';
import { OrganizationEntity } from '../../../organizations/entities/organization.entity';
import { PersonEntity } from '../../../people/entities/person.entity';
import { PositionEntity } from '../../../positions/entities/position.entity';
import { SpaceEntity } from '../../../spaces/entities/space.entity';

import { CandidateEntity } from './candidate.entity';
import { HiringProcessPersonalDocumentEntity } from './hiring-process-personal-document.entity';
import { HiringProcessRegulationEntity } from './hiring-process-regulation.entity';

export enum HiringProcessStatus {
  DRAFT = 'DRAFT',
  INVITATION_SENT = 'INVITATION_SENT',
  CERTIFICATE_PENDING = 'CERTIFICATE_PENDING',
  DOCUMENTS_REQUESTED = 'DOCUMENTS_REQUESTED',
  DOCUMENTS_SUBMITTED = 'DOCUMENTS_SUBMITTED',
  DOCUMENTS_REJECTED = 'DOCUMENTS_REJECTED',
  DOCUMENTS_APPROVED = 'DOCUMENTS_APPROVED',
  REGULATIONS_SENT = 'REGULATIONS_SENT',
  REGULATIONS_CONFIRMED = 'REGULATIONS_CONFIRMED',
  HIRING_DOCUMENTS_SENT = 'HIRING_DOCUMENTS_SENT',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum NotifyChannel {
  EMAIL = 'EMAIL',
  SMS = 'SMS',
}

@Entity({ name: 'hiring_processes' })
export class HiringProcessEntity extends BaseDbEntity {
  @ManyToOne(() => SpaceEntity)
  @JoinColumn({ name: 'space_id', foreignKeyConstraintName: 'hiring_process_space' })
  space?: SpaceEntity;

  @Column({ name: 'space_id', type: 'uuid', nullable: false })
  @RelationId((d: HiringProcessEntity) => d.space)
  spaceId: string;

  @ManyToOne(() => OrganizationEntity, (o) => o.documents)
  @JoinColumn({ name: 'organization_id', foreignKeyConstraintName: 'hiring_process_organizations' })
  organization?: OrganizationEntity;

  @Column({ name: 'organization_id', type: 'uuid', nullable: false })
  @RelationId((d: HiringProcessEntity) => d.organization)
  organizationId: string;

  @OneToOne(() => CandidateEntity)
  @JoinColumn({ name: 'candidate_id', foreignKeyConstraintName: 'hiring_process_candidate' })
  candidate?: CandidateEntity;

  @Column({ name: 'candidate_id', type: 'uuid', nullable: false })
  @RelationId((d: HiringProcessEntity) => d.candidate)
  candidateId: string;

  @ManyToOne(() => PersonEntity)
  @JoinColumn({
    name: 'responsible_person_id',
    foreignKeyConstraintName: 'hiring_process_responsible_person',
  })
  responsiblePerson?: PersonEntity;

  @Column({ name: 'responsible_person_id', type: 'uuid', nullable: false })
  @RelationId((a: HiringProcessEntity) => a.responsiblePerson)
  responsiblePersonId: string;

  // Информация о должности
  @ManyToOne(() => DepartmentEntity)
  @JoinColumn({ name: 'department_id' })
  department?: DepartmentEntity;

  @RelationId((e: HiringProcessEntity) => e.department)
  @Column({ name: 'department_id', type: 'uuid', nullable: false })
  departmentId: string;

  @ManyToOne(() => PositionEntity)
  @JoinColumn({ name: 'position_id' })
  position?: PositionEntity;

  @Column({ name: 'position_id', type: 'uuid', nullable: false })
  @RelationId((e: HiringProcessEntity) => e.position)
  positionId: string;

  @Column({ name: 'start_date', type: 'date', nullable: true })
  startDate: Date | null;

  @Column({
    type: 'enum',
    enum: HiringProcessStatus,
  })
  status: HiringProcessStatus;

  @Column({
    name: 'notify_channel',
    type: 'enum',
    enum: NotifyChannel,
  })
  notifyChannel: NotifyChannel;

  @OneToMany(
    () => HiringProcessPersonalDocumentEntity,
    (hiringPersonalDocumentType) => hiringPersonalDocumentType.hiringProcess,
    { cascade: true },
  )
  requiredDocuments?: HiringProcessPersonalDocumentEntity[];

  @Column({ name: 'required_documents_requested_at', type: 'timestamptz', nullable: true })
  requiredDocumentsRequestedAt: Date | null;

  @Column({ name: 'required_documents_skipped_at', type: 'timestamptz', nullable: true })
  requiredDocumentsSkippedAt: Date | null;

  @Column({ name: 'required_documents_accepted_at', type: 'timestamptz', nullable: true })
  requiredDocumentsAcceptedAt: Date | null;

  @Column({ name: 'documents_check_comment', type: 'varchar', length: 1000, nullable: true })
  requiredDocumentsRejectComment: string | null;

  @Column('uuid', { name: 'rejected_documents_ids', array: true, default: [] })
  rejectedDocumentsIds: string[];

  @OneToMany(() => HiringProcessRegulationEntity, (h) => h.hiringProcess, { cascade: true })
  regulations?: HiringProcessRegulationEntity[];

  @Column({ name: 'regulations_requested_at', type: 'timestamptz', nullable: true })
  regulationsRequestedAt: Date | null;

  @Column({ name: 'regulations_skipped_at', type: 'timestamptz', nullable: true })
  regulationsSkippedAt: Date | null;

  @Column({ name: 'regulations_signed_at', type: 'timestamptz', nullable: true })
  regulationsSignedAt: Date | null;

  @Column({ name: 'agreement_signed_at', type: 'timestamptz', nullable: true })
  agreementSignedAt: Date | null;

  @ManyToMany(() => FileEntity)
  @JoinTable({
    name: 'hiring_processes_attachments',
    joinColumn: { name: 'hiring_process_id' },
    inverseJoinColumn: { name: 'file_id' },
  })
  attachments?: FileEntity[];

  @Column({ name: 'finished_at', type: 'timestamptz', nullable: true })
  finishedAt: Date | null;

  @Column({ name: 'cancelled_at', type: 'timestamptz', nullable: true })
  cancelledAt: Date | null;

  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt: Date | null;

  @OneToOne(() => DocumentsGroupEntity, (e) => e.hiringProcess)
  hiringDocumentsGroup?: DocumentsGroupEntity | null;

  @OneToMany(() => DocumentEntity, (d) => d.hiringProcess)
  hiringDocuments?: DocumentEntity[];
}

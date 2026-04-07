import {
  AfterLoad,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  RelationId,
} from 'typeorm';

import { BaseDbEntity } from '../../../shared/db/base.entity';
import { EmployeeEntity } from '../../employees/entities/employee.entity';
import { NqesSignProcessEntity } from '../../nqes/entities/nqes-sign-process.entity';
import { NqesSignatureEntity } from '../../nqes/entities/nqes-signature.entity';
import { OrganizationEntity } from '../../organizations/entities/organization.entity';
import { PersonEntity } from '../../people/entities/person.entity';
import { RelationFieldType } from '../../relations/relations.types';
import { SpaceEntity } from '../../spaces/entities/space.entity';
import { StatementTypeEntity } from '../../statements-types/entities/statement-type.entity';

import { StatementAnswerEntity } from './statement-answer.entity';
import { StatementRequestEntity } from './statement-request.entity';

export enum StatementAnswerType {
  SIGNED_AND_STAMPED_SCAN = 'SIGNED_AND_STAMPED_SCAN',
  E_SIGNED_FILE = 'E_SIGNED_FILE',
}

export enum EStatementStatus {
  CREATED = 'CREATED',
  IN_PROCESS = 'IN_PROCESS',
  REJECTED = 'REJECTED',
  DONE = 'DONE',
}

@Entity({ name: 'statements' })
export class StatementEntity extends BaseDbEntity {
  @ManyToOne(() => SpaceEntity, (s) => s.applicationsTypes)
  @JoinColumn({ name: 'space_id', foreignKeyConstraintName: 'statement_space' })
  space?: SpaceEntity;

  @Column({ name: 'space_id', type: 'uuid', nullable: false })
  @RelationId((d: StatementEntity) => d.space)
  spaceId: string;

  @ManyToOne(() => OrganizationEntity)
  @JoinColumn({
    name: 'organization_id',
    foreignKeyConstraintName: 'statement_organization',
  })
  organization: OrganizationEntity;

  @Column({ name: 'organization_id', type: 'uuid', nullable: false })
  @RelationId((e: StatementEntity) => e.organization)
  organizationId: string;

  @Column({ name: 'person_id', type: 'uuid', nullable: false })
  @RelationId((c: StatementEntity) => c.person)
  personId: string;

  @ManyToOne(() => PersonEntity, (p) => p.statements)
  @JoinColumn({ name: 'person_id' })
  person?: PersonEntity;

  @ManyToOne(() => EmployeeEntity, (p) => p.statements)
  @JoinColumn({ name: 'employee_id', foreignKeyConstraintName: 'statement_employee' })
  employee?: EmployeeEntity;

  @Column({ name: 'employee_id', type: 'uuid', nullable: false })
  @RelationId((d: StatementEntity) => d.employee)
  employeeId: string;

  @ManyToOne(() => StatementTypeEntity, (p) => p.statements)
  @JoinColumn({ name: 'type_id', foreignKeyConstraintName: 'statement_type' })
  type?: StatementTypeEntity;

  @Column({ name: 'type_id', type: 'uuid', nullable: false })
  @RelationId((d: StatementEntity) => d.type)
  typeId: string;

  @Column({
    name: 'answer_type',
    enum: StatementAnswerType,
    nullable: false,
    default: StatementAnswerType.SIGNED_AND_STAMPED_SCAN,
  })
  answerType: StatementAnswerType;

  @Column({ name: 'send_on_mail', type: 'boolean', nullable: false, default: false })
  sendOnMail: boolean;

  @Column({ type: 'varchar', nullable: true, length: 100 })
  number: string;

  @Column({ type: 'text', nullable: true })
  comment: string;

  @CreateDateColumn({ name: 'request_created_at' })
  requestCreatedAt: Date;

  @Column({ name: 'started_work_at', type: 'date', nullable: true })
  startedWorkAt: Date | null;

  @ManyToOne(() => PersonEntity)
  @JoinColumn({
    name: 'responsible_person_id',
    foreignKeyConstraintName: 'statement_responsible_person',
  })
  responsiblePerson: PersonEntity | null;

  @Column({ name: 'responsible_person_id', type: 'uuid', nullable: true })
  @RelationId((a: StatementEntity) => a.responsiblePerson)
  responsiblePersonId: string | null;

  @OneToOne(() => StatementRequestEntity)
  @JoinColumn({
    name: 'request_id',
    foreignKeyConstraintName: 'statement_request',
  })
  request: StatementRequestEntity;

  @Column({ name: 'request_id', type: 'uuid', nullable: false })
  @RelationId((a: StatementEntity) => a.request)
  requestId: string;

  @OneToOne(() => StatementAnswerEntity)
  @JoinColumn({
    name: 'answer_id',
    foreignKeyConstraintName: 'statement_answer',
  })
  answer: StatementAnswerEntity | null;

  @Column({ name: 'answer_id', type: 'uuid', nullable: true })
  @RelationId((a: StatementEntity) => a.answer)
  answerId: string | null;

  @ManyToOne(() => PersonEntity)
  @JoinColumn({
    name: 'signer_person_id',
    foreignKeyConstraintName: 'statement_signer_person',
  })
  signerPerson?: PersonEntity | null;

  @Column({ name: 'signer_person_id', type: 'uuid', nullable: true })
  @RelationId((a: StatementEntity) => a.signerPerson)
  signerPersonId: string | null;

  @Column({ name: 'send_on_signing_at', type: 'timestamp', nullable: true })
  sendOnSigningAt: Date | null;

  @Column({ name: 'flow_completed_at', type: 'timestamp', nullable: true })
  flowCompletedAt: Date | null;

  @Column({ name: 'reject_reason', type: 'text', nullable: true })
  rejectReason: string;

  @Column({ name: 'rejected_at', type: 'timestamp', nullable: true })
  rejectedAt: Date | null;

  @Column('jsonb', { nullable: true })
  templateFields: { key: string; value: string | number | boolean }[] | null;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamp', nullable: true })
  deletedAt: Date | null;

  @OneToOne(() => NqesSignatureEntity, (e) => e.statement)
  nqesSignatures?: NqesSignatureEntity[];

  @OneToOne(() => NqesSignProcessEntity, (e) => e.statement)
  nqesSignProcesses?: NqesSignProcessEntity[];

  public status: EStatementStatus;

  related?: RelationFieldType[];

  @AfterLoad()
  updateStatus() {
    if (this.flowCompletedAt !== null) {
      this.status = EStatementStatus.DONE;
      return;
    }

    if (this.rejectedAt !== null) {
      this.status = EStatementStatus.REJECTED;
      return;
    }

    if (this.startedWorkAt !== null) {
      this.status = EStatementStatus.IN_PROCESS;
      return;
    }

    this.status = EStatementStatus.CREATED;
  }
}

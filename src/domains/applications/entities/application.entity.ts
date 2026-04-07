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

import { FileEntity } from '../../../files/entities/file.entity';
import { BaseDbEntity } from '../../../shared/db/base.entity';
import { ApplicationTypeEntity } from '../../applications-types/entities/application-type.entity';
import { CommentEntity } from '../../comments/entities/comment.entity';
import { EmployeeEntity } from '../../employees/entities/employee.entity';
import { NqesSignProcessEntity } from '../../nqes/entities/nqes-sign-process.entity';
import { NqesSignatureEntity } from '../../nqes/entities/nqes-signature.entity';
import { PersonEntity } from '../../people/entities/person.entity';
import { RelationFieldType } from '../../relations/relations.types';
import { RouteEntity } from '../../routes/entities/route.entity';
import { QesEntity } from '../../signatures/entities/qes.entity';
import { SesEntity } from '../../signatures/entities/ses.entity';
import { SpaceEntity } from '../../spaces/entities/space.entity';

@Entity({ name: 'applications' })
export class ApplicationEntity extends BaseDbEntity {
  @Column({ type: 'date', nullable: false })
  date: string;

  @Column({ type: 'varchar', length: 4000, nullable: true })
  notice: string | null;

  @ManyToOne(() => ApplicationTypeEntity, (at) => at.applications)
  @JoinColumn({
    name: 'application_type_id',
    foreignKeyConstraintName: 'applications_application_type',
  })
  applicationType?: ApplicationTypeEntity;

  @Column({ name: 'application_type_id', type: 'uuid', nullable: false })
  @RelationId((a: ApplicationEntity) => a.applicationType)
  applicationTypeId: string;

  @ManyToOne(() => EmployeeEntity, (p) => p.applications)
  @JoinColumn({ name: 'employee_id', foreignKeyConstraintName: 'applications_employee' })
  employee?: EmployeeEntity;

  @Column({ name: 'employee_id', type: 'uuid', nullable: false })
  @RelationId((d: ApplicationEntity) => d.employee)
  employeeId: string;

  @ManyToOne(() => PersonEntity, (p) => p.responsibleApplications)
  @JoinColumn({ name: 'responsible_id', foreignKeyConstraintName: 'applications_responsible' })
  responsible: PersonEntity | null;

  @Column({ name: 'responsible_id', type: 'uuid', nullable: true })
  @RelationId((d: ApplicationEntity) => d.responsible)
  responsibleId: string | null;

  @ManyToOne(() => SpaceEntity, (s) => s.applications)
  @JoinColumn({ name: 'space_id', foreignKeyConstraintName: 'applications_space' })
  space?: SpaceEntity | undefined;

  @Column({ name: 'space_id', nullable: false, type: 'uuid' })
  @RelationId((o: ApplicationEntity) => o.space)
  spaceId: string;

  @OneToOne(() => FileEntity)
  @JoinColumn({ name: 'file_id', foreignKeyConstraintName: 'applications_file' })
  file?: FileEntity;

  @Column({ name: 'file_id', type: 'uuid', nullable: false })
  @RelationId((a: ApplicationEntity) => a.file)
  fileId: string;

  @OneToOne(() => FileEntity)
  @JoinColumn({
    name: 'print_form_file_id',
    foreignKeyConstraintName: 'applications_print_form_file',
  })
  printFormFile?: FileEntity;

  @Column({ name: 'print_form_file_id', type: 'uuid', nullable: false })
  @RelationId((a: ApplicationEntity) => a.printFormFile)
  printFormFileId: string;

  @ManyToMany(() => FileEntity)
  @JoinTable({ joinColumn: { name: 'application_id' }, inverseJoinColumn: { name: 'file_id' } })
  attachments?: FileEntity[];

  @OneToMany(() => CommentEntity, (c) => c.application, { cascade: true })
  comments?: CommentEntity[];

  commentsCount?: number;

  @Column({ name: 'rejected_at', type: 'timestamp', nullable: true })
  rejectedAt: Date | null;

  @Column({ name: 'reject_reason', type: 'text', nullable: true })
  rejectReason: string | null;

  @Column({ name: 'flow_completed_at', type: 'timestamp', nullable: true })
  flowCompletedAt: Date | null;

  @Column({ name: 'wredc_data_file_id', type: 'uuid', nullable: true })
  @RelationId((d: ApplicationEntity) => d.wredcDataFile)
  wredcDataFileId: string | null;

  @OneToOne(() => FileEntity)
  @JoinColumn({
    name: 'wredc_data_file_id',
    foreignKeyConstraintName: 'applications_wredc_data_file',
  })
  wredcDataFile: FileEntity;

  @OneToOne(() => RouteEntity, (r) => r.application, { cascade: true })
  route?: RouteEntity;

  @OneToMany(() => SesEntity, (s) => s.application)
  sesSignatures?: SesEntity[];

  @OneToMany(() => QesEntity, (s) => s.application)
  qesSignatures?: QesEntity[];

  @OneToMany(() => NqesSignatureEntity, (e) => e.document)
  nqesSignatures?: NqesSignatureEntity[];

  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt: Date | null;

  @Column({ name: 'awaiting_my_signing', type: 'boolean', nullable: true })
  awaitingMySigning?: boolean;

  @OneToMany(() => NqesSignProcessEntity, (e) => e.application)
  nqesSignProcesses?: NqesSignProcessEntity[];

  @Column('jsonb', { nullable: true })
  templateFields: { key: string; value: string | number | boolean }[] | null;

  related?: RelationFieldType[];
}

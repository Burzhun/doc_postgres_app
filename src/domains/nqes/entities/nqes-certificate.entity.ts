import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryColumn,
  RelationId,
} from 'typeorm';

import { FileEntity } from '../../../files/entities/file.entity';
import { CandidateEntity } from '../../hiring/process/entities/candidate.entity';
import { PersonEntity } from '../../people/entities/person.entity';
import { SpaceEntity } from '../../spaces/entities/space.entity';

import { NqesRegisterRequestEntity } from './nqes-register-request.entity';
import { NqesSignProcessEntity } from './nqes-sign-process.entity';

@Entity('nqes_certificates')
export class NqesCertificateEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'space_id', type: 'uuid', nullable: false })
  @RelationId((p: NqesCertificateEntity) => p.space)
  spaceId: string;

  @ManyToOne(() => SpaceEntity, (s) => s.nqesCertificates)
  @JoinColumn({ name: 'space_id', foreignKeyConstraintName: 'nqes_certificates_space' })
  space?: SpaceEntity;

  @Column({ name: 'person_id', type: 'uuid', nullable: true })
  @RelationId((e: NqesCertificateEntity) => e.person)
  personId: string | null;

  @ManyToOne(() => PersonEntity, (e) => e.nqesCertificates)
  @JoinColumn({ name: 'person_id', foreignKeyConstraintName: 'nqes_certificates_person' })
  person?: PersonEntity | null;

  @Column({ name: 'candidate_id', type: 'uuid', nullable: true })
  @RelationId((e: NqesCertificateEntity) => e.candidate)
  candidateId: string | null;

  @OneToOne(() => CandidateEntity, (e) => e.nqesCertificates)
  @JoinColumn({
    name: 'candidate_id',
    foreignKeyConstraintName: 'nqes_certificates_candidate',
  })
  candidate?: CandidateEntity | null;

  @Column({ name: 'holder_id', type: 'uuid', nullable: false })
  holderId: string;

  @Column({ name: 'holder_first_name', length: 60, nullable: false })
  holderFirstName: string;

  @Column({ name: 'holder_last_name', length: 60, nullable: false })
  holderLastName: string;

  @Column({ name: 'holder_patronymic', type: 'varchar', length: 60, nullable: false })
  holderPatronymic: string | null;

  @Column({ type: 'varchar', nullable: false })
  thumbprint: string;

  @Column({ name: 'valid_from', type: 'timestamp', nullable: false })
  validFrom: Date;

  @Column({ name: 'valid_to', type: 'timestamp', nullable: false })
  validTo: Date;

  @Column({ name: 'subject_key_id', type: 'varchar', nullable: false })
  subjectKeyId: string;

  @Column({ name: 'file_id', type: 'uuid', nullable: false })
  @RelationId((e: NqesCertificateEntity) => e.file)
  fileId: string;

  @OneToOne(() => FileEntity)
  @JoinColumn({ name: 'file_id', foreignKeyConstraintName: 'nqes_certificates_file_id' })
  file?: FileEntity;

  @Column({ name: 'print_form_file_id', type: 'varchar', nullable: false })
  @RelationId((e: NqesCertificateEntity) => e.printFormFile)
  printFormFileId: string;

  @OneToOne(() => FileEntity)
  @JoinColumn({
    name: 'print_form_file_id',
    foreignKeyConstraintName: 'nqes_certificates_print_form_file_id',
  })
  printFormFile: FileEntity;

  @Column({ name: 'signed_print_form_file_id', type: 'uuid', nullable: true })
  @RelationId((e: NqesCertificateEntity) => e.signedPrintFormFile)
  signedPrintFormFileId: string | null;

  @OneToOne(() => FileEntity)
  @JoinColumn({
    name: 'signed_print_form_file_id',
    foreignKeyConstraintName: 'nqes_certificates_signed_print_form_file',
  })
  signedPrintFormFile?: FileEntity | null;

  @Column({ name: 'send_print_form_required', type: 'boolean', nullable: false })
  sendPrintFormRequired: boolean;

  @Column({ name: 'issue_request_event_id', type: 'uuid', nullable: false })
  @RelationId((e: NqesCertificateEntity) => e.issueRequestEvent)
  issueRequestEventId: string;

  @ManyToOne(() => NqesRegisterRequestEntity, (e) => e.certificates)
  @JoinColumn({
    name: 'issue_request_event_id',
    foreignKeyConstraintName: 'nqes_certificates_issue_request_event',
  })
  issueRequestEvent?: NqesRegisterRequestEntity;

  @OneToMany(() => NqesSignProcessEntity, (e) => e.certificate)
  signProcesses?: NqesSignProcessEntity[];
}

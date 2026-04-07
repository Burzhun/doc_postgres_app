import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryColumn,
  RelationId,
} from 'typeorm';

import { CandidateEntity } from '../../hiring/process/entities/candidate.entity';
import { PersonEntity } from '../../people/entities/person.entity';
import { SpaceEntity } from '../../spaces/entities/space.entity';

import { NqesCertificateEntity } from './nqes-certificate.entity';

export enum RegisterNqesRequestCheckStatus {
  SUCCESS = 'SUCCESS',
  FAILURE = 'FAILURE',
}

export enum NqesIssueIdentificationType {
  PERSONAL = 'Личная',
  EPGU = 'ЕПГУПредгенерацияКлюча',
}

@Entity('nqes_register_requests')
export class NqesRegisterRequestEntity {
  @PrimaryColumn('varchar', { name: 'event_id', length: 32 })
  eventId: string;

  @Column({ name: 'space_id', type: 'uuid', nullable: false })
  @RelationId((p: NqesRegisterRequestEntity) => p.space)
  spaceId: string;

  @ManyToOne(() => SpaceEntity, (s) => s.registerNqesCertificatesRequests)
  @JoinColumn({ name: 'space_id', foreignKeyConstraintName: 'nqes_register_requests_space' })
  space?: SpaceEntity;

  @Column({ name: 'person_id', type: 'uuid', nullable: true })
  @RelationId((e: NqesRegisterRequestEntity) => e.person)
  personId: string | null;

  @OneToOne(() => PersonEntity, (e) => e.nqesRegisterRequests)
  @JoinColumn({ name: 'person_id', foreignKeyConstraintName: 'nqes_register_requests_person' })
  person?: PersonEntity | null;

  @Column({ name: 'candidate_id', type: 'uuid', nullable: true })
  @RelationId((e: NqesRegisterRequestEntity) => e.candidate)
  candidateId: string | null;

  @OneToOne(() => CandidateEntity, (e) => e.nqesRegisterRequests)
  @JoinColumn({
    name: 'candidate_id',
    foreignKeyConstraintName: 'nqes_register_requests_candidate',
  })
  candidate?: CandidateEntity | null;

  @Column({
    name: 'identification_type',
    type: 'enum',
    enum: NqesIssueIdentificationType,
    default: NqesIssueIdentificationType.PERSONAL,
  })
  identificationType: NqesIssueIdentificationType;

  @Column({
    name: 'check_status',
    type: 'enum',
    enum: RegisterNqesRequestCheckStatus,
    nullable: true,
  })
  checkStatus: RegisterNqesRequestCheckStatus | null;

  @Column({ name: 'epgu_identification_started_at', type: 'timestamp', nullable: true })
  epguIdentificationStartedAt: Date | null;

  @Column({ name: 'check_errors', type: 'text', nullable: true })
  checkErrors: string | null;

  @Column({ name: 'client_error', type: 'varchar', nullable: true })
  clientError: string | null;

  @Column({ name: 'client_error_detail', type: 'varchar', nullable: true })
  clientErrorDetail: string | null;

  @Column({ type: 'boolean', nullable: false })
  completed: boolean;

  @Column({ name: 'created_abonent_id', type: 'uuid', nullable: true })
  createdAbonentId: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @OneToMany(() => NqesCertificateEntity, (e) => e.issueRequestEvent)
  certificates?: NqesCertificateEntity[];
}

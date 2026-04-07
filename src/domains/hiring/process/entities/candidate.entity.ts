import { Column, Entity, JoinColumn, ManyToOne, OneToMany, OneToOne, RelationId } from 'typeorm';

import { FileEntity } from '../../../../files/entities/file.entity';
import { BaseDbEntity } from '../../../../shared/db/base.entity';
import { NqesCertificateEntity } from '../../../nqes/entities/nqes-certificate.entity';
import { NqesRegisterRequestEntity } from '../../../nqes/entities/nqes-register-request.entity';
import { Gender } from '../../../people/people.constants';
import { SpaceEntity } from '../../../spaces/entities/space.entity';
import { UserEntity } from '../../../users/entities/user.entity';

import { HiringProcessEntity } from './hiring-process.entity';

@Entity({ name: 'candidates' })
export class CandidateEntity extends BaseDbEntity {
  @ManyToOne(() => SpaceEntity)
  @JoinColumn({ name: 'space_id', foreignKeyConstraintName: 'candidate_space' })
  space?: SpaceEntity;

  @Column({ name: 'space_id', type: 'uuid', nullable: false })
  @RelationId((d: CandidateEntity) => d.space)
  spaceId: string;

  @OneToOne(() => HiringProcessEntity, (r) => r.candidate, { cascade: true })
  hiringProcess?: HiringProcessEntity;

  @OneToOne(() => UserEntity, (e) => e.hiringCandidate)
  user?: UserEntity | null;

  // Персональные данные (все nullable)
  @Column({ type: 'varchar', length: 50, nullable: true })
  firstName: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  lastName: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  patronymic: string | null;

  @Column({ name: 'no_patronymic', type: 'boolean', default: false })
  noPatronymic: boolean;

  @Column({ type: 'date', nullable: true })
  birthDate: Date | null;

  @Column('enum', {
    enum: Gender,
    nullable: true,
  })
  gender: Gender | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  email: string | null;

  @Column({ name: 'phone_number', type: 'varchar', length: 50, nullable: true })
  phoneNumber: string | null;

  @Column({ name: 'passport_series', type: 'varchar', length: 10, nullable: true })
  passportSeries: string | null;

  @Column({ name: 'passport_number', type: 'varchar', length: 10, nullable: true })
  passportNumber: string | null;

  @Column({ name: 'passport_issuer', type: 'varchar', length: 100, nullable: true })
  passportIssuer: string | null;

  @Column({ name: 'passport_issue_date', type: 'date', nullable: true })
  passportIssueDate: Date | null;

  @Column({ name: 'passport_department_code', type: 'varchar', length: 10, nullable: true })
  passportDepartmentCode: string | null;

  @Column({ name: 'birth_place', type: 'varchar', length: 50, nullable: true })
  birthPlace: string | null;

  // ИНН и СНИЛС (nullable)
  @Column({ name: 'inn', type: 'varchar', length: 12, nullable: true })
  inn: string | null;

  @Column({ name: 'snils', type: 'varchar', length: 11, nullable: true })
  snils: string | null;

  @Column({ name: 'nqes_abonent_id', type: 'uuid', nullable: true })
  nqesAbonentId: string | null;

  @Column({ name: 'nqes_license_end_date', type: 'date', nullable: true })
  nqesLicenseEndDate: string | null;

  @Column({ name: 'nqes_application_file_id', type: 'uuid', nullable: true })
  @RelationId((e: CandidateEntity) => e.nqesApplicationFile)
  nqesApplicationFileId: string | null;

  @OneToOne(() => FileEntity)
  @JoinColumn({
    name: 'nqes_application_file_id',
    foreignKeyConstraintName: 'candidate_nqes_application_file',
  })
  nqesApplicationFile?: FileEntity | null;

  @Column({ name: 'passport_scan_file_id', type: 'uuid', nullable: true })
  @RelationId((e: CandidateEntity) => e.passportScanFile)
  passportScanFileId: string | null;

  @OneToOne(() => FileEntity)
  @JoinColumn({
    name: 'passport_scan_file_id',
    foreignKeyConstraintName: 'candidate_passport_scan_file_id',
  })
  passportScanFile?: FileEntity | null;

  @Column({ name: 'consent_pdn_file_id', type: 'uuid', nullable: true })
  @RelationId((e: CandidateEntity) => e.consentPdnFile)
  consentPdnFileId: string | null;

  @OneToOne(() => FileEntity)
  @JoinColumn({
    name: 'consent_pdn_file_id',
    foreignKeyConstraintName: 'candidate_consent_pdn_file_id',
  })
  consentPdnFile?: FileEntity | null;

  @OneToMany(() => NqesRegisterRequestEntity, (e) => e.candidate)
  nqesRegisterRequests?: NqesRegisterRequestEntity[];

  @OneToMany(() => NqesCertificateEntity, (e) => e.candidate)
  nqesCertificates?: NqesCertificateEntity[];
}

import { Column, Entity, JoinColumn, ManyToOne, OneToMany, OneToOne, RelationId } from 'typeorm';

import { FileEntity } from '../../../files/entities/file.entity';
import { BaseDbEntity } from '../../../shared/db/base.entity';
import { ApplicationEntity } from '../../applications/entities/application.entity';
import { CommentEntity } from '../../comments/entities/comment.entity';
import { DepartmentEntity } from '../../departments/entities/department.entity';
import { DocumentEntity } from '../../documents/entities/document.entity';
import { EmployeeEntity } from '../../employees/entities/employee.entity';
import { InvitationEntity } from '../../invitations/entities/invitation.entity';
import { NqesCertificateEntity } from '../../nqes/entities/nqes-certificate.entity';
import { NqesRegisterRequestEntity } from '../../nqes/entities/nqes-register-request.entity';
import { OrganizationEntity } from '../../organizations/entities/organization.entity';
import { OrganizationSignerEntity } from '../../organizations/entities/organization-signer.entity';
import { PoaEntity } from '../../poas/entities/poa.entity';
import { SpaceEntity } from '../../spaces/entities/space.entity';
import { StatementEntity } from '../../statements/entities/statement.entity';
import { StatementResponsibleEntity } from '../../statements-responsibles/entities/statement-responsible.entity';
import { UserEntity } from '../../users/entities/user.entity';
import { Gender } from '../people.constants';

@Entity({ name: 'people' })
export class PersonEntity extends BaseDbEntity {
  @Column({ name: 'external_id', nullable: true, type: 'uuid' })
  externalId: string | null;

  @Column({ name: 'first_name', length: 255 })
  firstName: string;

  @Column({ name: 'last_name', length: 255 })
  lastName: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  patronymic: string | null;

  @Column({ name: 'phone_number', type: 'varchar', length: 50, nullable: true })
  phoneNumber: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  email: string | null;

  @Column({ name: 'passport_series', type: 'varchar', length: 4, nullable: false })
  passportSeries: string;

  @Column({ name: 'passport_number', type: 'varchar', length: 6, nullable: false })
  passportNumber: string;

  @Column({ name: 'inn', type: 'varchar', length: 12, nullable: false })
  inn: string;

  @Column({ name: 'snils', type: 'varchar', length: 11, nullable: false })
  snils: string;

  @Column({ type: 'enum', enum: Gender, nullable: true })
  gender: Gender | null;

  @Column({ name: 'birth_date', type: 'date', nullable: true })
  birthDate: Date | null;

  @Column({ name: 'issuer', type: 'varchar', length: 200, nullable: true })
  issuer: string;

  @Column({ name: 'issue_date', type: 'date', nullable: true })
  issueDate: Date | null;

  @Column({ name: 'department_code', type: 'varchar', length: 6, nullable: true })
  departmentCode: string;

  @Column({ name: 'birth_place', type: 'varchar', length: 150, nullable: true })
  birthPlace: string;

  @Column({ name: 'nqes_abonent_id', type: 'uuid', nullable: true })
  nqesAbonentId: string | null;

  @Column({ name: 'nqes_license_end_date', type: 'date', nullable: true })
  nqesLicenseEndDate: string | null;

  @Column({ name: 'nqes_application_file_id', type: 'uuid', nullable: true })
  @RelationId((e: PersonEntity) => e.nqesApplicationFile)
  nqesApplicationFileId: string | null;

  @OneToOne(() => FileEntity)
  @JoinColumn({
    name: 'nqes_application_file_id',
    foreignKeyConstraintName: 'person_nqes_application_file',
  })
  nqesApplicationFile?: FileEntity | null;

  @Column({ name: 'passport_scan_file_id', type: 'uuid', nullable: true })
  @RelationId((e: PersonEntity) => e.passportScanFile)
  passportScanFileId: string | null;

  @OneToOne(() => FileEntity)
  @JoinColumn({
    name: 'passport_scan_file_id',
    foreignKeyConstraintName: 'person_passport_scan_file_id',
  })
  passportScanFile?: FileEntity | null;

  @Column({ name: 'consent_pdn_file_id', type: 'uuid', nullable: true })
  @RelationId((e: PersonEntity) => e.consentPdnFile)
  consentPdnFileId: string | null;

  @OneToOne(() => FileEntity)
  @JoinColumn({
    name: 'consent_pdn_file_id',
    foreignKeyConstraintName: 'person_consent_pdn_file_id',
  })
  consentPdnFile?: FileEntity | null;

  @ManyToOne(() => SpaceEntity, (s) => s.people)
  @JoinColumn({ name: 'space_id', foreignKeyConstraintName: 'person_space' })
  space?: SpaceEntity;

  @Column({ name: 'space_id', type: 'uuid', nullable: false })
  @RelationId((p: PersonEntity) => p.space)
  spaceId: string;

  @OneToOne(() => UserEntity, (u) => u.person)
  user?: UserEntity;

  @OneToMany(() => EmployeeEntity, (e) => e.person)
  employees: EmployeeEntity[];

  @OneToMany(() => DocumentEntity, (e) => e.creator)
  createdDocuments: DocumentEntity[];

  @OneToMany(() => DocumentEntity, (e) => e.responsible)
  responsibleDocuments: DocumentEntity[];

  @OneToMany(() => ApplicationEntity, (a) => a.responsible)
  responsibleApplications: ApplicationEntity[];

  @OneToMany(() => OrganizationEntity, (o) => o.topManager)
  managedOrganizations: OrganizationEntity[];

  @OneToMany(() => DepartmentEntity, (d) => d.manager)
  managedDepartments: DepartmentEntity[];

  @OneToMany(() => CommentEntity, (c) => c.person)
  comments: CommentEntity[];

  @OneToMany(() => InvitationEntity, (i) => i.person)
  invitations: InvitationEntity[];

  @OneToMany(() => NqesCertificateEntity, (e) => e.person)
  nqesCertificates?: NqesCertificateEntity[];

  @OneToMany(() => NqesRegisterRequestEntity, (e) => e.person)
  nqesRegisterRequests?: NqesRegisterRequestEntity[];

  @OneToMany(() => PoaEntity, (e) => e.principalPerson)
  poas?: PoaEntity;

  @OneToMany(() => PoaEntity, (e) => e.representativePerson)
  representativePersonPoas?: PoaEntity[];

  @OneToMany(() => OrganizationSignerEntity, (e) => e.person)
  organizationsSigner?: OrganizationSignerEntity[];

  @OneToMany(() => StatementEntity, (e) => e.person)
  statements?: StatementEntity[];

  @OneToMany(() => StatementResponsibleEntity, (e) => e.person)
  statementsResponsible?: StatementResponsibleEntity[];
}

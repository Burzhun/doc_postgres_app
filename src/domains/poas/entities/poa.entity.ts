import { Column, Entity, JoinColumn, ManyToOne, OneToMany, OneToOne, RelationId } from 'typeorm';

import { FileEntity } from '../../../files/entities/file.entity';
import { BaseDbEntity } from '../../../shared/db/base.entity';
import { OrganizationEntity } from '../../organizations/entities/organization.entity';
import { PersonEntity } from '../../people/entities/person.entity';
import { QesEntity } from '../../signatures/entities/qes.entity';
import { SpaceEntity } from '../../spaces/entities/space.entity';

export enum PoaStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  SENT = 'SENT',
}

@Entity({ name: 'poas' })
export class PoaEntity extends BaseDbEntity {
  @Column({ type: 'enum', enum: PoaStatus, default: PoaStatus.DRAFT })
  status: PoaStatus;

  @Column({ name: 'space_id', nullable: false, type: 'uuid' })
  @RelationId((e: PoaEntity) => e.space)
  spaceId: string;

  @ManyToOne(() => SpaceEntity, (e) => e.poas)
  @JoinColumn({ name: 'space_id', foreignKeyConstraintName: 'poas_space' })
  space?: SpaceEntity;

  @Column({ name: 'principal_person_id', nullable: false, type: 'uuid' })
  @RelationId((e: PoaEntity) => e.principalPerson)
  principalPersonId: string;

  @ManyToOne(() => PersonEntity, (e) => e.poas)
  @JoinColumn({ name: 'principal_person_id', foreignKeyConstraintName: 'poas_principal_person' })
  principalPerson?: PersonEntity;

  @Column({ name: 'principal_signature_file_id', type: 'uuid', nullable: true })
  @RelationId((e: PoaEntity) => e.principalSignatureFile)
  principalSignatureFileId: string | null;

  @OneToOne(() => FileEntity)
  @JoinColumn({
    name: 'principal_signature_file_id',
    foreignKeyConstraintName: 'poas_principal_signature_file',
  })
  principalSignatureFile?: FileEntity | null;

  @Column({ name: 'representative_person_id', type: 'uuid', nullable: false })
  @RelationId((e: PoaEntity) => e.representativePerson)
  representativePersonId: string;

  @ManyToOne(() => PersonEntity, (p) => p.representativePersonPoas)
  @JoinColumn({
    name: 'representative_person_id',
    foreignKeyConstraintName: 'poas_representative_person',
  })
  representativePerson?: PersonEntity;

  @Column({ name: 'organization_id', type: 'uuid', nullable: false })
  @RelationId((e: PoaEntity) => e.organization)
  organizationId: string;

  @ManyToOne(() => OrganizationEntity, (e) => e.poas)
  @JoinColumn({ name: 'organization_id', foreignKeyConstraintName: 'poas_organization' })
  organization?: OrganizationEntity;

  @Column({ type: 'varchar', nullable: false })
  number: string;

  @Column({ name: 'xml_file_id', type: 'uuid', nullable: true })
  @RelationId((e: PoaEntity) => e.xmlFile)
  xmlFileId: string | null;

  @OneToOne(() => FileEntity)
  @JoinColumn({ name: 'xml_file_id', foreignKeyConstraintName: 'poas_xml_file' })
  xmlFile?: FileEntity;

  // TODO: Удалить default после миграций
  @Column({
    name: 'date_start',
    type: 'timestamp',
    nullable: false,
    default: '0001-01-01 00:00:00',
  })
  dateStart: string;

  @Column({ name: 'date_end', type: 'timestamp', nullable: false, default: '0001-01-01 00:00:00' })
  dateEnd: string;

  @OneToMany(() => QesEntity, (e) => e.poa)
  qesSignatures?: QesEntity[];
}

import { Column, Entity, JoinColumn, ManyToOne, RelationId } from 'typeorm';

import { BaseDbEntity } from '../../../shared/db/base.entity';
import { PersonEntity } from '../../people/entities/person.entity';
import { PoaEntity } from '../../poas/entities/poa.entity';

import { OrganizationEntity } from './organization.entity';

@Entity('organizations_signers')
export class OrganizationSignerEntity extends BaseDbEntity {
  @Column({ name: 'organization_id', type: 'uuid', nullable: false })
  @RelationId((e: OrganizationSignerEntity) => e.organization)
  organizationId: string;

  @ManyToOne(() => OrganizationEntity, (e) => e.signers)
  @JoinColumn({
    name: 'organization_id',
    foreignKeyConstraintName: 'organizations_signers_organization',
  })
  organization?: OrganizationEntity;

  @Column({ name: 'person_id', type: 'uuid', nullable: false })
  @RelationId((e: OrganizationSignerEntity) => e.person)
  personId: string;

  @ManyToOne(() => PersonEntity, (e) => e.organizationsSigner)
  @JoinColumn({ name: 'person_id', foreignKeyConstraintName: 'organizations_signers_person' })
  person?: PersonEntity;

  @Column({ name: 'poa_id', type: 'uuid', nullable: false })
  @RelationId((e: OrganizationSignerEntity) => e.poa)
  poaId: string;

  @ManyToOne(() => PoaEntity)
  @JoinColumn({ name: 'poa_id', foreignKeyConstraintName: 'organizations_signers_poa' })
  poa?: PoaEntity;
}

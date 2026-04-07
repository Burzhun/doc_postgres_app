import { Column, Entity, JoinColumn, OneToMany, OneToOne, RelationId } from 'typeorm';

import { OrganizationEntity } from '../../../domains/organizations/entities/organization.entity';
import { SpaceEntity } from '../../../domains/spaces/entities/space.entity';
import { BaseDbEntity } from '../../../shared/db/base.entity';

export enum IntegrationType {
  Sync1C = '1C',
}

@Entity('integrations')
export class IntegrationEntity extends BaseDbEntity {
  @Column({ name: 'space_id', type: 'uuid', nullable: false })
  @RelationId((e: IntegrationEntity) => e.space)
  spaceId: string;

  @OneToOne(() => SpaceEntity, (e) => e.integration)
  @JoinColumn({ name: 'space_id', foreignKeyConstraintName: 'integrations_space' })
  space?: SpaceEntity;

  @Column({ name: 'api_key', type: 'uuid', nullable: true })
  apiKey: string | null;

  @Column({ enum: IntegrationType, nullable: false })
  type: IntegrationType;

  @OneToMany(() => OrganizationEntity, (e) => e.integration)
  organizations?: OrganizationEntity[];
}

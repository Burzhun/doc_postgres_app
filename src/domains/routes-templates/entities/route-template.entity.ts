import {
  Column,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  RelationId,
} from 'typeorm';

import { BaseDbEntity } from '../../../shared/db/base.entity';
import { ApplicationTypeEntity } from '../../applications-types/entities/application-type.entity';
import { DocumentTypeEntity } from '../../documents-types/entities/document-type.entity';
import { OrganizationEntity } from '../../organizations/entities/organization.entity';
import { RouteEntity } from '../../routes/entities/route.entity';
import { SpaceEntity } from '../../spaces/entities/space.entity';

import { StageTemplateEntity } from './stage-template.entity';

export enum RouteType {
  APPLICATION = 'APPLICATION',
  DOCUMENT = 'DOCUMENT',
}

@Entity('routes_templates')
export class RouteTemplateEntity extends BaseDbEntity {
  @Column({ type: 'varchar', length: 255, nullable: false })
  name: string;

  @ManyToOne(() => SpaceEntity, (s) => s.routes)
  @JoinColumn({ name: 'space_id', foreignKeyConstraintName: 'route_space' })
  space?: SpaceEntity;

  @Column({ name: 'space_id', type: 'uuid', nullable: false })
  @RelationId((r: RouteTemplateEntity) => r.space)
  spaceId: string;

  @Column({ name: 'organization_id', type: 'uuid', nullable: true })
  @RelationId((r: RouteTemplateEntity) => r.organization)
  organizationId: string | null;

  @ManyToOne(() => OrganizationEntity, (o) => o.routesTemplates)
  @JoinColumn({ name: 'organization_id', foreignKeyConstraintName: 'route_organization' })
  organization?: OrganizationEntity | null;

  @Column({ type: 'boolean', default: true, nullable: false })
  active: boolean;

  @Column({ name: 'signing_object_type', type: 'enum', enum: RouteType, nullable: false })
  signingObjectType: RouteType;

  @OneToMany(() => StageTemplateEntity, (s) => s.route, { cascade: true })
  stages?: StageTemplateEntity[];

  @OneToMany(() => RouteEntity, (r) => r.template)
  routesInstances?: RouteEntity;

  @OneToMany(() => DocumentTypeEntity, (t) => t.defaultRouteTemplate)
  documentsTypesAsDefault?: DocumentTypeEntity[];

  @OneToMany(() => ApplicationTypeEntity, (t) => t.routeTemplate)
  applicationTypesAsDefault?: ApplicationTypeEntity[];

  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt: Date | null;
}

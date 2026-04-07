import { Column, Entity, JoinColumn, ManyToOne, OneToMany, OneToOne, RelationId } from 'typeorm';

import { BaseDbEntity } from '../../../shared/db/base.entity';
import { ApplicationEntity } from '../../applications/entities/application.entity';
import { DocumentEntity } from '../../documents/entities/document.entity';
import { RouteTemplateEntity } from '../../routes-templates/entities/route-template.entity';

import { StageEntity } from './stage.entity';

@Entity('routes')
export class RouteEntity extends BaseDbEntity {
  @ManyToOne(() => RouteTemplateEntity, (r) => r.routesInstances)
  template?: RouteTemplateEntity;

  @Column({ name: 'template_id', type: 'uuid', nullable: true })
  @RelationId((r: RouteEntity) => r.template)
  templateId: string | null;

  @OneToOne(() => DocumentEntity, (d) => d.route)
  @JoinColumn({ name: 'document_id', foreignKeyConstraintName: 'route_document' })
  document?: DocumentEntity | null;

  @Column({ name: 'document_id', type: 'uuid', nullable: true })
  @RelationId((r: RouteEntity) => r.document)
  documentId: string | null;

  @ManyToOne(() => ApplicationEntity, (a) => a.route)
  @JoinColumn({ name: 'application_id', foreignKeyConstraintName: 'route_application' })
  application?: ApplicationEntity | null;

  @Column({ name: 'application_id', type: 'uuid', nullable: true })
  @RelationId((r: RouteEntity) => r.document)
  applicationId: string | null;

  @OneToMany(() => StageEntity, (s) => s.route, { cascade: true })
  stages?: StageEntity[];
}

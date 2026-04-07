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
import { DocumentEntity } from '../../documents/entities/document.entity';
import { MintrudDocumentTypeEntity } from '../../mintrud-documents-types/entities/mintrud-document-type.entity';
import { RouteTemplateEntity } from '../../routes-templates/entities/route-template.entity';
import { SpaceEntity } from '../../spaces/entities/space.entity';

@Entity({ name: 'documents_types' })
export class DocumentTypeEntity extends BaseDbEntity {
  @Column({ name: 'external_id', type: 'uuid', nullable: true })
  externalId: string | null;

  @Column({ type: 'text', nullable: false })
  name: string;

  @ManyToOne(() => SpaceEntity, (s) => s.documentsTypes)
  @JoinColumn({ name: 'space_id', foreignKeyConstraintName: 'document_type_space' })
  space?: SpaceEntity;

  @Column({ name: 'space_id', type: 'uuid', nullable: false })
  @RelationId((d: DocumentTypeEntity) => d.space)
  spaceId: string;

  @Column({ name: 'signing_by_employee_ses_enabled', type: 'bool', nullable: false })
  signingByEmployeeSesEnabled: boolean;

  @Column({ name: 'substitutor_creation_hint_enabled', type: 'bool', nullable: false })
  substitutorCreationHintEnabled: boolean;

  @Column({ type: 'bool', nullable: false })
  visible: boolean;

  @Column({ name: 'default_route_template_id', type: 'uuid', nullable: true })
  @RelationId((t: DocumentTypeEntity) => t.defaultRouteTemplate)
  defaultRouteTemplateId: string | null;

  @ManyToOne(() => RouteTemplateEntity, (t) => t.documentsTypesAsDefault)
  @JoinColumn({
    name: 'default_route_template_id',
    foreignKeyConstraintName: 'document_type_default_route_template',
  })
  defaultRouteTemplate: RouteTemplateEntity;

  @ManyToOne(() => MintrudDocumentTypeEntity, (t) => t.documentsTypes)
  @JoinColumn({
    name: 'mintrud_document_type_id',
    foreignKeyConstraintName: 'document_type_mintrud_type',
  })
  mintrudDocumentType?: MintrudDocumentTypeEntity;

  @Column({ name: 'mintrud_document_type_id', type: 'uuid', nullable: false })
  @RelationId((t: DocumentTypeEntity) => t.mintrudDocumentType)
  mintrudDocumentTypeId: string;

  @OneToMany(() => DocumentEntity, (d) => d.documentType)
  documents?: DocumentEntity[];

  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt: Date | null;
}

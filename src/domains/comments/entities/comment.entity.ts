import { Column, Entity, JoinColumn, ManyToOne, RelationId } from 'typeorm';

import { BaseDbEntity } from '../../../shared/db/base.entity';
import { ApplicationEntity } from '../../applications/entities/application.entity';
import { DocumentEntity } from '../../documents/entities/document.entity';
import { PersonEntity } from '../../people/entities/person.entity';

@Entity('comments')
export class CommentEntity extends BaseDbEntity {
  @Column({ name: 'person_id', type: 'uuid', nullable: false })
  @RelationId((c: CommentEntity) => c.person)
  personId: string;

  @ManyToOne(() => PersonEntity, (p) => p.comments)
  @JoinColumn({ name: 'person_id' })
  person?: PersonEntity;

  @Column({ type: 'text', nullable: false })
  text: string;

  @Column({ name: 'document_id', type: 'uuid', nullable: true })
  @RelationId((c: CommentEntity) => c.document)
  documentId: string | null;

  @ManyToOne(() => DocumentEntity, (d) => d.comments)
  @JoinColumn({ name: 'document_id' })
  document?: DocumentEntity | null;

  @Column({ name: 'application_id', type: 'uuid', nullable: true })
  @RelationId((c: CommentEntity) => c.application)
  applicationId: string | null;

  @ManyToOne(() => ApplicationEntity, (a) => a.comments)
  @JoinColumn({ name: 'application_id' })
  application?: ApplicationEntity | null;
}

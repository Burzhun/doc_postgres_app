import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, RelationId } from 'typeorm';

import { DocumentEntity } from '../../documents/entities/document.entity';
import { SesEntity } from '../../signatures/entities/ses.entity';
import { UserEntity } from '../../users/entities/user.entity';

@Entity('reviews')
export class ReviewEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'document_id', type: 'uuid', nullable: true })
  @RelationId((s: ReviewEntity) => s.document)
  documentId: string | null;

  @ManyToOne(() => DocumentEntity)
  @JoinColumn({ name: 'document_id', foreignKeyConstraintName: 'review_document' })
  document?: DocumentEntity | null;

  @Column({ name: 'user_id', type: 'uuid', nullable: false })
  @RelationId((s: ReviewEntity) => s.user)
  userId: string;

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'review_user' })
  user?: UserEntity;

  @Column({ name: 'ses_signature_id', type: 'uuid', nullable: false })
  @RelationId((s: ReviewEntity) => s.sesSignature)
  sesSignatureId: string;

  @ManyToOne(() => SesEntity)
  @JoinColumn({ name: 'ses_signature_id', foreignKeyConstraintName: 'review_signature' })
  sesSignature?: SesEntity;
}

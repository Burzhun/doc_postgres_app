import { Column, Entity, JoinColumn, ManyToOne, OneToOne, RelationId } from 'typeorm';

import { BaseDbEntity } from '../../../../shared/db/base.entity';
import { DocumentEntity } from '../../../documents/entities/document.entity';
import { SesEntity } from '../../../signatures/entities/ses.entity';

import { HiringProcessEntity } from './hiring-process.entity';

@Entity({ name: 'hiring_process_regulations' })
export class HiringProcessRegulationEntity extends BaseDbEntity {
  @ManyToOne(() => HiringProcessEntity, (o) => o.regulations)
  @JoinColumn({ name: 'hiring_process_id', foreignKeyConstraintName: 'hiring_regulations_process' })
  hiringProcess: HiringProcessEntity;

  @Column({ name: 'hiring_process_id', type: 'uuid', nullable: false })
  @RelationId((d: HiringProcessRegulationEntity) => d.hiringProcess)
  hiringProcessId: string;

  @ManyToOne(() => DocumentEntity, (o) => o.hiringProcessSignatures)
  @JoinColumn({
    name: 'document_id',
    foreignKeyConstraintName: 'hiring_process_regulation_document',
  })
  document: DocumentEntity;

  @Column({ name: 'document_id', type: 'uuid', nullable: false })
  @RelationId((d: HiringProcessRegulationEntity) => d.document)
  documentId: string;

  @OneToOne(() => SesEntity)
  @JoinColumn({
    name: 'signature_id',
    foreignKeyConstraintName: 'hiring_process_regulation_signature_id',
  })
  sesSignature: SesEntity | null;

  @Column({ name: 'signature_id', type: 'uuid', nullable: true })
  @RelationId((d: HiringProcessRegulationEntity) => d.sesSignature)
  sesSignatureId: string | null;
}

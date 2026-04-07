import { Column, Entity, JoinColumn, ManyToOne, OneToOne, RelationId } from 'typeorm';

import { FileEntity } from '../../../../files/entities/file.entity';
import { BaseDbEntity } from '../../../../shared/db/base.entity';
import { PersonalDocumentTypeEntity } from '../../../personal-documents-types/entities/personal-documents-type.entity';

import { HiringProcessEntity } from './hiring-process.entity';

@Entity({ name: 'hiring_process_personal_document_type' })
export class HiringProcessPersonalDocumentEntity extends BaseDbEntity {
  @Column({ name: 'hiring_process_id', type: 'uuid', nullable: false })
  @RelationId((d: HiringProcessPersonalDocumentEntity) => d.hiringProcess)
  hiringProcessId: string;

  @ManyToOne(() => HiringProcessEntity, (hiringProcess) => hiringProcess.requiredDocuments)
  @JoinColumn({
    name: 'hiring_process_id',
    foreignKeyConstraintName: 'hirng_process_id',
  })
  hiringProcess: HiringProcessEntity;

  @Column({ name: 'document_type_id', type: 'uuid', nullable: false })
  @RelationId((d: HiringProcessPersonalDocumentEntity) => d.documentType)
  documentTypeId: string;

  @ManyToOne(() => PersonalDocumentTypeEntity, (documentType) => documentType.processToDocument)
  @JoinColumn({
    name: 'document_type_id',
    foreignKeyConstraintName: 'document_type_id',
  })
  documentType: PersonalDocumentTypeEntity;

  @OneToOne(() => FileEntity)
  @JoinColumn({
    name: 'file_id',
    foreignKeyConstraintName: 'hiring_process_personal_document_file',
  })
  file: FileEntity | null;

  @Column({ name: 'file_id', type: 'uuid', nullable: true })
  @RelationId((d: HiringProcessPersonalDocumentEntity) => d.file)
  fileId: string | null;
}

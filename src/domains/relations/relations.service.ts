import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { ApplicationEntity } from '../applications/entities/application.entity';
import { ApplicationTypeEntity } from '../applications-types/entities/application-type.entity';
import { DocumentEntity } from '../documents/entities/document.entity';
import { DocumentTypeEntity } from '../documents-types/entities/document-type.entity';
import { StatementEntity } from '../statements/entities/statement.entity';
import { StatementTypeEntity } from '../statements-types/entities/statement-type.entity';

import { CreateRelatedEntitiesDto } from './dto/create-related-entities.dto';
import { RelationEntity } from './entities/relations.entity';
import { RelationExtendedType, RelationType } from './relations.constants';
import { RelationFieldType } from './relations.types';

export type Relation = {
  id: string;
  sourceType: RelationType;
  relationId: string;
  relationType: RelationType;
};

@Injectable()
export class RelationsService {
  constructor(@InjectRepository(RelationEntity) private repo: Repository<RelationEntity>) {}

  async loadRelatedEntities(id: string, em?: EntityManager) {
    const query = (
      em
        ? em.createQueryBuilder(RelationEntity, 'relations')
        : this.repo.createQueryBuilder('relations')
    )
      .leftJoinAndMapMany(
        'relations.document',
        DocumentEntity,
        'relatedDocument',
        `(relatedDocument.id=relations.attachedEntityId and relations.entityId = :documentId and relations.attachedEntityType=:relationTypeDocument)
        OR
        relatedDocument.id=relations.entityId and relations.attachedEntityId = :documentId2 and relations.entityType=:relationTypeDocument2`,
        {
          relationTypeDocument: RelationType.DOCUMENT,
          relationTypeDocument2: RelationType.DOCUMENT,
          documentId: id,
          documentId2: id,
        },
      )
      .leftJoinAndMapMany(
        'relations.application',
        ApplicationEntity,
        'relatedApplication',
        `(relatedApplication.id=relations.attachedEntityId and relations.entityId = :applicationId and relations.attachedEntityType=:relationTypeApplication)
        OR
        relatedApplication.id=relations.entityId and relations.attachedEntityId = :applicationId2 and relations.entityType=:relationTypeApplication2`,
        {
          relationTypeApplication: RelationType.APPLICATION,
          applicationId: id,
          relationTypeApplication2: RelationType.APPLICATION,
          applicationId2: id,
        },
      )
      .leftJoinAndMapMany(
        'relations.statement',
        StatementEntity,
        'relatedStatement',
        `(relatedStatement.id=relations.attachedEntityId and relations.entityId = :statementId and relations.attachedEntityType=:relationTypeStatement)
        OR
        relatedStatement.id=relations.entityId and relations.attachedEntityId = :statementId2 and relations.entityType=:relationTypeStatement2`,
        {
          relationTypeStatement: RelationType.STATEMENT,
          statementId: id,
          relationTypeStatement2: RelationType.STATEMENT,
          statementId2: id,
        },
      )
      .leftJoinAndMapOne(
        'relatedDocument.documentType',
        DocumentTypeEntity,
        'documentType',
        'documentType.id=relatedDocument.documentTypeId',
        {},
      )
      .leftJoinAndMapOne(
        'relatedApplication.applicationType',
        ApplicationTypeEntity,
        'applicationType',
        'applicationType.id=relatedApplication.applicationTypeId',
        {},
      )
      .leftJoinAndMapOne(
        'relatedStatement.type',
        StatementTypeEntity,
        'statementType',
        'statementType.id=relatedStatement.typeId',
        {},
      )
      .where('relations.entityId = :id', { id })
      .orWhere('relations.attachedEntityId = :id', { id });
    const result = await query.getMany();
    return (result as RelationExtendedType[])
      .map((r) => {
        if (r.document?.length)
          return {
            type: RelationType.DOCUMENT,
            document: r.document[0],
          };
        if (r.application?.length)
          return {
            type: RelationType.APPLICATION,
            application: r.application[0],
          };
        if (r.statement?.length)
          return {
            type: RelationType.STATEMENT,
            statement: r.statement[0],
          };
        return false;
      })
      .filter((t) => t !== false) as RelationFieldType[];
  }

  async setRelatedEntities(relation: CreateRelatedEntitiesDto) {
    return await this.repo.manager.transaction(async (em) => {
      await this.clearPrevEntities(relation.id, em);
      if (!relation.entities.length) return [];

      const entities = relation.entities.map((r) => {
        return em.create(RelationEntity, {
          entityId: relation.id,
          entityType: relation.type,
          attachedEntityId: r.relationId,
          attachedEntityType: r.relationType,
        });
      });
      await em.save(entities);
      return await this.loadRelatedEntities(relation.id, em);
    });
  }

  async clearPrevEntities(id: string, em: EntityManager) {
    await em.delete(RelationEntity, { entityId: id });
    await em.delete(RelationEntity, { attachedEntityId: id });
  }
}

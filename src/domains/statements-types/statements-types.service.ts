import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectEntityManager } from '@nestjs/typeorm';
import { EntityManager, FindOneOptions } from 'typeorm';

import { FileEntity } from '../../files/entities/file.entity';
import { TemplateFieldEntity } from '../template-fields/entities/template-field.entity';

import { CreateStatementTypeDto } from './dto/create-statement-type.dto';
import { UpdateStatementTypeDto } from './dto/update-statement-type.dto';
import { StatementTypeEntity } from './entities/statement-type.entity';

@Injectable()
export class StatementsTypesService {
  constructor(@InjectEntityManager() private readonly manager: EntityManager) {}

  async create(spaceId: string, dto: CreateStatementTypeDto) {
    const isFileExists = await this.manager.existsBy(FileEntity, { id: dto.requestTemplateFileId });
    if (!isFileExists) {
      throw new BadRequestException('requestTemplateFileId not exists');
    }

    const templateFields = dto.templateFields.map((tf) =>
      this.manager.create(TemplateFieldEntity, tf),
    );

    const statementType = this.manager.create(StatementTypeEntity, {
      ...dto,
      spaceId,
      templateFields,
      system: false,
    });

    const saved = await this.manager.save(statementType);

    return await this.findById(spaceId, saved.id);
  }

  async update(spaceId: string, id: string, dto: UpdateStatementTypeDto) {
    return await this.manager.transaction(async (em) => {
      const found = await this.findById(spaceId, id, em);
      if (!found) throw new NotFoundException();

      if (dto.requestTemplateFileId) {
        const isFileExists = await em.existsBy(FileEntity, { id: dto.requestTemplateFileId });
        if (!isFileExists) {
          throw new BadRequestException('requestTemplateFileId not exists');
        }
      }

      if (dto.templateFields) {
        const dtoKeys = dto.templateFields.map((tf) => tf.key);
        const toDelete = found.templateFields?.filter((tf) => !dtoKeys.includes(tf.key)) ?? [];

        if (toDelete.length) {
          await em.delete(TemplateFieldEntity, toDelete);
          found.templateFields = found.templateFields?.filter((tf) => !toDelete.includes(tf));
        }

        found.templateFields = dto.templateFields.map((tf) => {
          const existing = found.templateFields?.find((ftf) => tf.key === ftf.key);
          if (existing) {
            return em.merge<TemplateFieldEntity>(TemplateFieldEntity, existing, tf);
          }
          return em.create(TemplateFieldEntity, { ...tf, statementTypeId: id });
        });
        delete dto.templateFields;
      }

      if (found.requestTemplateFile) {
        delete found.requestTemplateFile;
      }

      const saved = await em.save(em.merge(StatementTypeEntity, found, dto) as StatementTypeEntity);

      return await this.findById(spaceId, saved.id, em);
    });
  }

  findAll(spaceId: string, withFields: boolean) {
    return this.manager.find(StatementTypeEntity, {
      where: { spaceId },
      relations: { templateFields: withFields },
      order: { createdAt: 'DESC', templateFields: withFields ? { order: 'ASC' } : undefined },
    });
  }

  async findById(spaceId: string, id: string, em?: EntityManager) {
    const options: FindOneOptions<StatementTypeEntity> = {
      where: { spaceId, id },
      relations: {
        requestTemplateFile: true,
        templateFields: true,
      },
      order: { createdAt: 'DESC' },
    };
    return await (em ? em : this.manager).findOne(StatementTypeEntity, options);
  }

  async delete(spaceId: string, id: string) {
    return this.manager.softDelete(StatementTypeEntity, { spaceId, id, system: false });
  }
}

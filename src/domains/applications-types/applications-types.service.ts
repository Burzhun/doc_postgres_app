import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectEntityManager } from '@nestjs/typeorm';
import { EntityManager, FindOneOptions } from 'typeorm';

import { FileEntity } from '../../files/entities/file.entity';
import { MintrudDocumentTypeEntity } from '../mintrud-documents-types/entities/mintrud-document-type.entity';
import { TemplateFieldEntity } from '../template-fields/entities/template-field.entity';

import { CreateApplicationTypeDto } from './dto/create-application-type.dto';
import { UpdateApplicationTypeDto } from './dto/update-application-type.dto';
import { ApplicationTypeCategory, ApplicationTypeEntity } from './entities/application-type.entity';
import { ApplicationTypeOrganizationEntity } from './entities/application-type-organization.entity';
import { ApplicationTypeErrors } from './application-types.constants';

@Injectable()
export class ApplicationsTypesService {
  constructor(@InjectEntityManager() private readonly manager: EntityManager) {}

  async create(spaceId: string, dto: CreateApplicationTypeDto) {
    const isMintrudDocumentTypeExists = await this.manager.existsBy(MintrudDocumentTypeEntity, {
      id: dto.mintrudDocumentTypeId,
    });
    if (!isMintrudDocumentTypeExists) {
      throw new BadRequestException(ApplicationTypeErrors.MINTRUD_DOCUMENT_TYPE_NOT_EXISTS);
    }

    const isFileExists = await this.manager.existsBy(FileEntity, { id: dto.defaultTemplateFileId });
    if (!isFileExists) {
      throw new BadRequestException(ApplicationTypeErrors.DEFAULT_TEMPLATE_FILE_NOT_EXISTS);
    }

    const templateFields = dto.templateFields.map((tf) =>
      this.manager.create(TemplateFieldEntity, tf),
    );

    const applicationType = this.manager.create(ApplicationTypeEntity, {
      ...dto,
      spaceId,
      templateFields,
      // только пользовательские виды заявлений могут быть созданы пользователями
      category: ApplicationTypeCategory.CUSTOM,
    });

    const saved = await this.manager.save(applicationType);

    return await this.findById(spaceId, saved.id);
  }

  async update(spaceId: string, id: string, dto: UpdateApplicationTypeDto) {
    return await this.manager.transaction(async (em) => {
      const found = await this.findById(spaceId, id, em);
      if (!found) throw new NotFoundException();
      if (dto.mintrudDocumentTypeId) {
        const isExists = await em.existsBy(MintrudDocumentTypeEntity, {
          id: dto.mintrudDocumentTypeId,
        });
        if (!isExists)
          throw new BadRequestException(ApplicationTypeErrors.MINTRUD_DOCUMENT_TYPE_NOT_EXISTS);
      }

      if (dto.defaultTemplateFileId) {
        const isFileExists = await em.existsBy(FileEntity, { id: dto.defaultTemplateFileId });
        if (!isFileExists) {
          throw new BadRequestException(ApplicationTypeErrors.DEFAULT_TEMPLATE_FILE_NOT_EXISTS);
        }
      }

      // Разрешено обновлять поля шаблона только в пользовательских видах заявлений
      // Остальные – фиксированы
      if (dto.organizationsTemplates && found.category == ApplicationTypeCategory.CUSTOM) {
        if (found.organizationsTemplates?.length)
          await em.delete(ApplicationTypeOrganizationEntity, found.organizationsTemplates);
        found.organizationsTemplates = dto.organizationsTemplates.map((ot) =>
          em.create(ApplicationTypeOrganizationEntity, { ...ot, applicationTypeId: id }),
        );
        delete dto.organizationsTemplates;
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
          return em.create(TemplateFieldEntity, { ...tf, applicationTypeId: id });
        });
        delete dto.templateFields;
      }

      if (found.defaultTemplateFile) {
        delete found.defaultTemplateFile;
      }

      const saved = await em.save(em.merge(ApplicationTypeEntity, found, dto));

      return await this.findById(spaceId, saved.id, em);
    });
  }

  findAll(spaceId: string, withFields: boolean) {
    return this.manager.find(ApplicationTypeEntity, {
      where: { spaceId },
      relations: { mintrudDocumentType: true, templateFields: withFields },
      order: { createdAt: 'DESC', templateFields: withFields ? { order: 'ASC' } : undefined },
    });
  }

  async findById(spaceId: string, id: string, em?: EntityManager) {
    const options: FindOneOptions<ApplicationTypeEntity> = {
      where: { spaceId, id },
      relations: {
        mintrudDocumentType: true,
        defaultTemplateFile: true,
        organizationsTemplates: true,
        templateFields: true,
      },
      order: { createdAt: 'DESC' },
    };
    return await (em ? em : this.manager).findOne(ApplicationTypeEntity, options);
  }

  async delete(spaceId: string, id: string) {
    const applicationType = await this.manager.findOne(ApplicationTypeEntity, {
      where: {
        spaceId,
        id,
      },
      relations: {
        applications: true,
      },
    });
    if (!applicationType) throw new BadRequestException(ApplicationTypeErrors.NOT_FOUND);
    if (applicationType.deletedAt)
      throw new BadRequestException(ApplicationTypeErrors.ALREADY_DELETED);
    if (applicationType.category !== ApplicationTypeCategory.CUSTOM)
      throw new BadRequestException(ApplicationTypeErrors.NOT_DELETABLE);

    if (applicationType.applications?.length)
      throw new BadRequestException(ApplicationTypeErrors.HAS_APPLICATIONS);

    const result = await this.manager.softDelete(ApplicationTypeEntity, applicationType.id);
    if (!result.affected) throw new BadRequestException(ApplicationTypeErrors.DELETE_FAILED);
  }
}

import { Logger } from '@nestjs/common';
import { readFile, readJSON } from 'fs-extra';
import { EntityManager } from 'typeorm';

import {
  ApplicationAttachmentsMode,
  ApplicationTypeCategory,
  ApplicationTypeEntity,
} from '../domains/applications-types/entities/application-type.entity';
import { MintrudDocumentTypeEntity } from '../domains/mintrud-documents-types/entities/mintrud-document-type.entity';
import { RouteTemplateEntity } from '../domains/routes-templates/entities/route-template.entity';
import { TemplateFieldType } from '../domains/template-fields/entities/template-field.entity';
import { FilesService } from '../files/files.service';
import { mimeTypes } from '../shared/lib/files';

type ConfigApplicationTypeTemplateField = {
  type: TemplateFieldType;
  name: string;
  key: string;
  required: boolean;
  order: number;
  options?: string[];
};

type ConfigApplicationType = {
  name: string;
  active: boolean;
  signingByEmployeeSesEnabled: boolean;
  substitutorCreationHintEnabled: boolean;
  allowRetroactively: boolean;
  category: ApplicationTypeCategory;
  attachmentsMode: ApplicationAttachmentsMode;
  attachmentsHint: string | null;
  mintrudDocumentTypeCode: string;
  templateFields: ConfigApplicationTypeTemplateField[];
};

export const createDefaultApplicationsTypes = async (
  spaceId: string,
  filesService: FilesService,
  em: EntityManager,
) => {
  const config: ConfigApplicationType[] = await readJSON('defaults/applications_types.json');

  const defaultRouteTemplate = await em.findOneBy(RouteTemplateEntity, {
    spaceId,
    name: 'Заявитель УНЭП > Кадровик (согл.) > Руководитель УКЭП',
  });
  if (!defaultRouteTemplate) {
    throw new Error('Не найден дефолтный маршрут для заявлений');
  }

  const mintrudDocumentsTypes = await em.find(MintrudDocumentTypeEntity, {});

  const entities: ApplicationTypeEntity[] = [];

  for (const at of config) {
    const atExists = await em.existsBy(ApplicationTypeEntity, {
      spaceId,
      category: at.category,
    });
    if (atExists) continue;

    const atEntity = em.create(ApplicationTypeEntity, { ...at, spaceId });

    const mintrudType = mintrudDocumentsTypes.find(
      (item) => item.code === at.mintrudDocumentTypeCode,
    );
    if (!mintrudType) {
      throw new Error(
        `Не найден код ${at.mintrudDocumentTypeCode} в справочнике классификатора кодов документов минтруда`,
      );
    }
    atEntity.mintrudDocumentTypeId = mintrudType.id;

    const templateFileBuffer = await readFile(`defaults/templates/${at.category}.docx`);
    const fileEntity = await filesService.uploadFileAsBuffer(
      templateFileBuffer,
      `${at.name}.docx`,
      mimeTypes.docx,
      em,
    );

    atEntity.defaultTemplateFileId = fileEntity.id;
    atEntity.routeTemplateId = defaultRouteTemplate.id;

    entities.push(atEntity);
  }

  await em.save(entities);

  Logger.log(`Default application types successfully created for space with id "${spaceId}"`);
};

export const updateDefaultApplicationsTypeFiles = async (
  spaceId: string,
  filesService: FilesService,
  em: EntityManager,
) => {
  const config: ConfigApplicationType[] = await readJSON('defaults/applications_types.json');

  const defaultRouteTemplate = await em.findOneBy(RouteTemplateEntity, {
    spaceId,
    name: 'Заявитель УНЭП > Кадровик (согл.) > Руководитель УКЭП',
  });
  if (!defaultRouteTemplate) {
    throw new Error('Не найден дефолтный маршрут для заявлений');
  }

  const mintrudDocumentsTypes = await em.find(MintrudDocumentTypeEntity, {});

  const entities: ApplicationTypeEntity[] = [];

  for (const at of config) {
    let applicationType = await em.findOneBy(ApplicationTypeEntity, {
      spaceId,
      category: at.category,
    });

    const mintrudType = mintrudDocumentsTypes.find(
      (item) => item.code === at.mintrudDocumentTypeCode,
    );
    if (!mintrudType) {
      throw new Error(
        `Не найден код ${at.mintrudDocumentTypeCode} в справочнике классификатора кодов документов минтруда`,
      );
    }

    if (!applicationType) {
      applicationType = em.create(ApplicationTypeEntity, { ...at, spaceId });
      applicationType.routeTemplateId = defaultRouteTemplate.id;
      applicationType.mintrudDocumentTypeId = mintrudType.id;
    }

    const templateFileBuffer = await readFile(`defaults/templates/${at.category}.docx`);
    const fileEntity = await filesService.uploadFileAsBuffer(
      templateFileBuffer,
      `${at.name}.docx`,
      mimeTypes.docx,
      em,
    );

    applicationType.defaultTemplateFileId = fileEntity.id;

    entities.push(applicationType);
  }

  await em.save(entities);

  Logger.log(`Default application types successfully created for space with id "${spaceId}"`);
};

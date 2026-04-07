import { Logger } from '@nestjs/common';
import { readFile, readJSON } from 'fs-extra';
import { EntityManager } from 'typeorm';

import {
  StatementTypeCategory,
  StatementTypeEntity,
} from '../domains/statements-types/entities/statement-type.entity';
import {
  TemplateFieldEntity,
  TemplateFieldType,
} from '../domains/template-fields/entities/template-field.entity';
import { FilesService } from '../files/files.service';
import { mimeTypes } from '../shared/lib/files';

type ConfigStatementType = {
  name: string;
  category: StatementTypeCategory;
  templateFields: {
    type: TemplateFieldType;
    name: string;
    key: string;
    required: boolean;
    order: number;
  }[];
};

export const createDefaultStatementsTypes = async (
  spaceId: string,
  filesService: FilesService,
  em: EntityManager,
) => {
  const statement_requests: ConfigStatementType[] = await readJSON(
    'defaults/statements_requests.json',
  );

  const entities: StatementTypeEntity[] = [];

  for (const statement_request of statement_requests) {
    const statementTypeExists = await em.existsBy(StatementTypeEntity, {
      spaceId,
      category: statement_request.category,
    });
    if (statementTypeExists) continue;
    const templateFields = statement_request.templateFields.map((tf) =>
      em.create(TemplateFieldEntity, tf),
    );

    const templateFileBuffer = await readFile(
      `defaults/statements_requests/${statement_request.category}.docx`,
    );
    const fileEntity = await filesService.uploadFileAsBuffer(
      templateFileBuffer,
      `${statement_request.name}.docx`,
      mimeTypes.docx,
      em,
    );

    const stEntity = em.create(StatementTypeEntity, {
      ...statement_request,
      spaceId,
      system: true,
      active: true,
      templateFields,
      requestTemplateFileId: fileEntity.id,
    });
    entities.push(stEntity);
  }

  await em.save(entities);

  Logger.log(`Default statements types successfully created for space with id "${spaceId}"`);
};

export const updateDefaultStatementsTypeFiles = async (
  spaceId: string,
  filesService: FilesService,
  em: EntityManager,
) => {
  const statement_requests: ConfigStatementType[] = await readJSON(
    'defaults/statements_requests.json',
  );

  const entities: StatementTypeEntity[] = [];

  for (const statement_request of statement_requests) {
    let stEntity = await em.findOneBy(StatementTypeEntity, {
      spaceId,
      category: statement_request.category,
    });

    const templateFileBuffer = await readFile(
      `defaults/statements_requests/${statement_request.category}.docx`,
    );
    const fileEntity = await filesService.uploadFileAsBuffer(
      templateFileBuffer,
      `${statement_request.name}.docx`,
      mimeTypes.docx,
      em,
    );
    const templateFields = statement_request.templateFields.map((tf) =>
      em.create(TemplateFieldEntity, tf),
    );

    if (!stEntity) {
      stEntity = em.create(StatementTypeEntity, {
        ...statement_request,
        spaceId,
        system: true,
        active: true,
        templateFields,
        requestTemplateFileId: fileEntity.id,
      });
    } else {
      stEntity.requestTemplateFileId = fileEntity.id;
    }

    entities.push(stEntity);
  }

  await em.save(entities);

  Logger.log(`Default statements types successfully created for space with id "${spaceId}"`);
};

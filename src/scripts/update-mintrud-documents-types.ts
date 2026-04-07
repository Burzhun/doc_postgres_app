import { Logger } from '@nestjs/common';
import { readJSON } from 'fs-extra';
import { DataSource } from 'typeorm';

import { MintrudDocumentTypeEntity } from '../domains/mintrud-documents-types/entities/mintrud-document-type.entity';

type StoredData = {
  id: string;
  name: string;
  code: string;
  signingByEmployeeSesEnabled: boolean;
  substitutorCreationHintEnabled: boolean;
};

export const updateMintrudDocumentsTypes = async (dataSource: DataSource) => {
  if (!dataSource.isInitialized) throw new Error('DataSource is not initialized');

  const data: StoredData[] = await readJSON('defaults/mintrud_types.json');

  const repo = dataSource.getRepository(MintrudDocumentTypeEntity);
  const entities = data.map((d) => repo.create(d));

  await repo.upsert(entities, ['code']);

  Logger.log('Mintrud documents types successfully updated');
};

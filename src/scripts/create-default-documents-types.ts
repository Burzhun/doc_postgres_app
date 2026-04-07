import { Logger } from '@nestjs/common';
import { readJSON } from 'fs-extra';
import { EntityManager } from 'typeorm';

import { DocumentTypeEntity } from '../domains/documents-types/entities/document-type.entity';

type DefaultListItem = {
  id: string;
  name: string;
  signingByEmployeeSesEnabled: boolean;
  substitutorCreationHintEnabled: boolean;
  externalId: null | string;
  mintrudDocumentType: {
    id: string;
  };
  visible: boolean;
};

export const createDefaultDocumentsTypesBySpaceId = async (spaceId: string, em: EntityManager) => {
  const data: DefaultListItem[] = await readJSON('defaults/documents_types.json');

  const entities = data.map((d) =>
    em.create(DocumentTypeEntity, {
      name: d.name,
      signingByEmployeeSesEnabled: d.signingByEmployeeSesEnabled,
      substitutorCreationHintEnabled: d.substitutorCreationHintEnabled,
      mintrudDocumentTypeId: d.mintrudDocumentType.id,
      visible: d.visible,
      spaceId,
    }),
  );

  await em.save(entities);

  Logger.log(`Default documents types successfully created for space with id "${spaceId}"`);
};

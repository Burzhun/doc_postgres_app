import { Logger } from '@nestjs/common';
import { EntityManager } from 'typeorm';

import {
  PersonalDocumentType,
  PersonalDocumentTypeEntity,
} from '../domains/personal-documents-types/entities/personal-documents-type.entity';

export const createDefaultPersonalDocumentsTypesBySpaceId = async (
  spaceId: string,
  em: EntityManager,
) => {
  const enumTypes = Object.values(PersonalDocumentType).filter((key) =>
    isNaN(Number(key)),
  ) as PersonalDocumentType[];
  const types = (
    await em.find(PersonalDocumentTypeEntity, {
      where: {
        spaceId,
      },
      select: {
        code: true,
      },
    })
  ).map((t) => t.code.toString());
  const personalTypesEntities: PersonalDocumentTypeEntity[] = [];
  enumTypes.forEach((type) => {
    if (type !== PersonalDocumentType.CUSTOM && !types.includes(type.toString())) {
      personalTypesEntities.push(
        em.create(PersonalDocumentTypeEntity, {
          spaceId,
          code: type,
          customName: null,
        }),
      );
    }
  });
  await em.save(personalTypesEntities);

  Logger.log(
    `Default personal documents types successfully created for space with id "${spaceId}"`,
  );
};

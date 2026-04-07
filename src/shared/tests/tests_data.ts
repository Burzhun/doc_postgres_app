import { PersonalDocumentType } from '../../domains/personal-documents-types/entities/personal-documents-type.entity';

export const mockTransactionMain = {
  create: jest.fn((_entityClass: any, entity: any) => {
    return entity;
  }),
  update: jest.fn(),
  softDelete: jest.fn(async (_entityClass: any, _entity: any) => {
    return {
      affected: 1,
    };
  }),
  save: jest.fn(async (entityClass: any, entity: any) => {
    return { ...entity, id: 'newId' };
  }),
};

export const generatePersonalDocumentType = (spaceId: string, id: string, customName?: string) => {
  return {
    spaceId,
    id,
    code: customName ? PersonalDocumentType.CUSTOM : PersonalDocumentType.PASSPORT,
    customName: customName || null,
  };
};

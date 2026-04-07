import { EntityManager, ObjectLiteral, Repository } from 'typeorm';

import { makeEntity } from './make-entity';

type OmittedEntityManagerKeys =
  | '@instanceof'
  | 'connection'
  | 'queryRunner'
  | 'repositories'
  | 'treeRepositories'
  | 'plainObjectToEntityTransformer'
  | 'hasId'
  | 'getId'
  | 'restore'
  | 'preload'
  | 'recover'
  | 'extend'
  | 'getRepository'
  | 'getTreeRepository'
  | 'getMongoRepository'
  | 'withRepository'
  | 'getCustomRepository'
  | 'release'
  | 'transaction';

export type MockedEntityManager = Record<
  keyof Omit<EntityManager, OmittedEntityManagerKeys>,
  jest.Mock
> & {
  transaction: jest.Mock<any, [cb: (em: MockedEntityManager) => any], any>;
  getTransactionManager: jest.Mock<MockedEntityManager, [], any>;
};

export const mockEntityManager = (): MockedEntityManager => {
  const manager = {
    getTransactionManager: jest.fn(),
    transaction: jest.fn(),
    query: jest.fn(),
    createQueryBuilder: jest.fn(),
    create: jest.fn(),
    merge: jest.fn((cls, entity, update) => {
      return makeEntity(cls, { ...update, ...entity });
    }),
    save: jest.fn(),
    remove: jest.fn(),
    softRemove: jest.fn(),
    insert: jest.fn(),
    upsert: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    softDelete: jest.fn(),
    exists: jest.fn(),
    existsBy: jest.fn(),
    count: jest.fn(),
    countBy: jest.fn(),
    sum: jest.fn(),
    average: jest.fn(),
    minimum: jest.fn(),
    maximum: jest.fn(),
    find: jest.fn(),
    findBy: jest.fn(),
    findAndCount: jest.fn(),
    findAndCountBy: jest.fn(),
    findByIds: jest.fn(),
    findOne: jest.fn(),
    findOneBy: jest.fn(),
    findOneById: jest.fn(),
    findOneOrFail: jest.fn(),
    findOneByOrFail: jest.fn(),
    clear: jest.fn(),
    increment: jest.fn(),
    decrement: jest.fn(),
  } as MockedEntityManager;

  manager.getTransactionManager.mockReturnValue(manager);
  manager.transaction.mockImplementation((cb: (em: MockedEntityManager) => any) => cb(manager));

  return manager;
};

type OmittedRepoKeys =
  | 'target'
  | 'queryRunner'
  | 'metadata'
  | 'hasId'
  | 'getId'
  | 'preload'
  | 'recover'
  | 'extend'
  | 'manager';

export type MockedRepository<T extends ObjectLiteral> = Record<
  keyof Omit<Repository<T>, OmittedRepoKeys>,
  jest.Mock
> & { manager: MockedEntityManager };

export const mockRepository = <T extends ObjectLiteral>(): MockedRepository<T> => {
  return {
    create: jest.fn((item) => item),
    createQueryBuilder: jest.fn(),
    merge: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
    softRemove: jest.fn(),
    insert: jest.fn(),
    update: jest.fn(),
    upsert: jest.fn(),
    delete: jest.fn(),
    softDelete: jest.fn(),
    restore: jest.fn(),
    exist: jest.fn(),
    exists: jest.fn(),
    existsBy: jest.fn(),
    count: jest.fn(),
    countBy: jest.fn(),
    sum: jest.fn(),
    average: jest.fn(),
    minimum: jest.fn(),
    maximum: jest.fn(),
    find: jest.fn(),
    findBy: jest.fn(),
    findAndCount: jest.fn(),
    findAndCountBy: jest.fn(),
    findByIds: jest.fn(),
    findOne: jest.fn(),
    findOneBy: jest.fn(),
    findOneById: jest.fn(),
    findOneOrFail: jest.fn(),
    findOneByOrFail: jest.fn(),
    query: jest.fn(),
    clear: jest.fn(),
    increment: jest.fn(),
    decrement: jest.fn(),
    manager: mockEntityManager(),
  };
};

export function createMockEntityManager(): jest.Mocked<EntityManager> {
  const manager = {
    getTransactionManager: jest.fn(),
    transaction: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    findOneBy: jest.fn(),
    existsBy: jest.fn(),
    save: jest.fn(),
    merge: jest.fn(),
    update: jest.fn(),
    create: jest.fn((entity: any, data: any) => Object.assign(new entity(), data)),
    remove: jest.fn(),
    delete: jest.fn(),
    softDelete: jest.fn(),
  } as any;
  manager.getTransactionManager.mockReturnValue(manager);
  manager.transaction.mockImplementation((cb: (em: MockedEntityManager) => any) => cb(manager));
  return manager;
}

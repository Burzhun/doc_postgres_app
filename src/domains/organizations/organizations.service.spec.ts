import { HttpModule } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { EntityManager } from 'typeorm';

import { makeEntity } from '../../shared/tests/make-entity';
import {
  createMockEntityManager,
  MockedRepository,
  mockRepository,
} from '../../shared/tests/mock-repository';
import { PersonEntity } from '../people/entities/person.entity';
import { PoaEntity } from '../poas/entities/poa.entity';
import { SpaceEntity } from '../spaces/entities/space.entity';
import { UserEntity } from '../users/entities/user.entity';

import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { AffiliationType, OrganizationEntity } from './entities/organization.entity';
import { OrganizationSignerEntity } from './entities/organization-signer.entity';
import { OrganizationsErrors } from './organizations.constants';
import { OrganizationsService } from './organizations.service';

describe('[OrganizationsService]: сервис организаций', () => {
  let organizationsService: OrganizationsService;
  let repo: MockedRepository<OrganizationEntity>;

  let spaceId: string;
  let organizationId: string;
  let topManagerId: string;
  let personId: string;
  let integrationId: string;

  beforeEach(async () => {
    spaceId = randomUUID();
    organizationId = randomUUID();
    topManagerId = randomUUID();
    personId = randomUUID();
    integrationId = randomUUID();

    repo = mockRepository<OrganizationEntity>();

    const module: TestingModule = await Test.createTestingModule({
      imports: [HttpModule],
      providers: [
        ConfigService,
        OrganizationsService,
        {
          provide: getRepositoryToken(OrganizationEntity),
          useValue: repo,
        },
        {
          provide: EntityManager,
          useValue: {},
        },
      ],
    }).compile();

    organizationsService = module.get<OrganizationsService>(OrganizationsService);
  });

  beforeEach(() => {
    const tx = repo.manager.getTransactionManager();

    tx.existsBy.mockImplementation(async (cls) => {
      if (cls === SpaceEntity) return { id: spaceId };
      return true;
    });

    tx.findOneBy.mockImplementation(async (cls) => {
      if (cls === PersonEntity) return { id: personId };
      return true;
    });

    tx.findOne.mockImplementation(async (cls, _condition) => {
      if (cls === OrganizationEntity) return { id: organizationId };
      return true;
    });

    tx.create.mockImplementation((cls, entity) => {
      return entity;
    });

    tx.save.mockImplementation(async (entity) => {
      return { id: organizationId, ...entity };
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('[create]: Создание организации', () => {
    it('Должен добавить новую организацию', async () => {
      const tx = repo.manager.getTransactionManager();

      const dto: CreateOrganizationDto & { spaceId: string } = {
        name: 'name1',
        shortName: 'short1',
        inn: 'inn1',
        kpp: 'kpp1',
        ogrn: 'ogrn1',
        address: 'address1',
        regionCode: 'region1',
        topManagerId,
        affiliationType: AffiliationType.ALL,
        signers: [
          {
            personId: randomUUID(),
            poaId: randomUUID(),
          },
        ],
        parentId: null,
        spaceId,
      };

      tx.find.mockImplementation(async (cls, _condition) => {
        if (cls === PersonEntity)
          return [
            {
              id: dto.signers[0].personId,
            },
          ];
        if (cls === PoaEntity)
          return [
            {
              id: dto.signers[0].poaId,
            },
          ];
      });

      await organizationsService.create(dto);

      expect(tx.save).toHaveBeenCalledTimes(1);
      expect(tx.save).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'name1',
          shortName: 'short1',
          inn: 'inn1',
          kpp: 'kpp1',
          ogrn: 'ogrn1',
          topManagerId,
          signers: dto.signers,
        }),
      );
    });

    it('Должен вернуть ошибку - доверенность не найдена', async () => {
      const tx = repo.manager.getTransactionManager();

      const dto: CreateOrganizationDto & { spaceId: string } = {
        name: 'name1',
        shortName: 'short1',
        inn: 'inn1',
        kpp: 'kpp1',
        ogrn: 'ogrn1',
        address: 'address1',
        regionCode: 'region1',
        topManagerId,
        affiliationType: AffiliationType.ALL,
        signers: [
          {
            personId: randomUUID(),
            poaId: randomUUID(),
          },
        ],
        parentId: null,
        spaceId,
      };

      tx.find.mockImplementation(async (cls, _condition) => {
        if (cls === PersonEntity)
          return [
            {
              id: dto.signers[0].personId,
            },
          ];
        if (cls === PoaEntity) return [];
      });

      await expect(async () => {
        await organizationsService.create(dto);
      }).rejects.toThrow(OrganizationsErrors.POA_NOT_FOUND);

      expect(tx.save).not.toHaveBeenCalled();
    });

    it('Должен вернуть ошибку - физ лицо не найдено', async () => {
      const tx = repo.manager.getTransactionManager();

      const dto: CreateOrganizationDto & { spaceId: string } = {
        name: 'name1',
        shortName: 'short1',
        inn: 'inn1',
        kpp: 'kpp1',
        ogrn: 'ogrn1',
        address: 'address1',
        regionCode: 'region1',
        topManagerId,
        affiliationType: AffiliationType.ALL,
        signers: [
          {
            personId: randomUUID(),
            poaId: randomUUID(),
          },
        ],
        parentId: null,
        spaceId,
      };

      tx.find.mockImplementation(async (cls, _condition) => {
        if (cls === PersonEntity) return [];
        if (cls === PoaEntity)
          return [
            {
              id: dto.signers[0].poaId,
            },
          ];
      });

      await expect(async () => {
        await organizationsService.create(dto);
      }).rejects.toThrow(OrganizationsErrors.PERSON_NOT_FOUND);

      expect(tx.save).not.toHaveBeenCalled();
    });

    it('Должен вернуть ошибку - не найдено физ. лицо, действующее без доверенности', async () => {
      const tx = repo.manager.getTransactionManager();

      const dto: CreateOrganizationDto & { spaceId: string } = {
        name: 'name1',
        shortName: 'short1',
        inn: 'inn1',
        kpp: 'kpp1',
        ogrn: 'ogrn1',
        address: 'address1',
        regionCode: 'region1',
        topManagerId,
        affiliationType: AffiliationType.ALL,
        signers: [
          {
            personId: randomUUID(),
            poaId: randomUUID(),
          },
        ],
        parentId: null,
        spaceId,
      };

      tx.findOneBy.mockImplementation(async (cls) => {
        if (cls === PersonEntity) return null;
        return true;
      });

      await expect(async () => {
        await organizationsService.create(dto);
      }).rejects.toThrow(OrganizationsErrors.TOP_MANAGER_NOT_FOUND);

      expect(tx.save).not.toHaveBeenCalled();
    });

    it('Должен вернуть ошибку - не найдено пространство', async () => {
      const tx = repo.manager.getTransactionManager();

      const dto: CreateOrganizationDto & { spaceId: string } = {
        name: 'name1',
        shortName: 'short1',
        inn: 'inn1',
        kpp: 'kpp1',
        ogrn: 'ogrn1',
        address: 'address1',
        regionCode: 'region1',
        topManagerId,
        affiliationType: AffiliationType.ALL,
        signers: [
          {
            personId: randomUUID(),
            poaId: randomUUID(),
          },
        ],
        parentId: null,
        spaceId,
      };

      tx.existsBy.mockImplementation(async (_cls) => {
        return false;
      });

      await expect(async () => {
        await organizationsService.create(dto);
      }).rejects.toThrow(OrganizationsErrors.SPACE_NOT_FOUND);

      expect(tx.save).not.toHaveBeenCalled();
    });
  });

  describe('[getChildOrganizations]: Получение дочерних организаций', () => {
    it('Должен вернуть дочерние организации', async () => {
      const child = { id: randomUUID(), parentId: organizationId };
      repo.findAndCount.mockResolvedValueOnce([[child], 1]);

      const result = await organizationsService.getChildOrganizations(organizationId);

      expect(repo.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({ where: { parentId: organizationId } }),
      );
      expect(result).toEqual({ data: [child], total: 1 });
    });
  });

  describe('[getSignersList]: Получение списка подписантов организации', () => {
    it('Должен вернуть топ-менеджера и подписантов', async () => {
      const mockEM = createMockEntityManager();
      (organizationsService as any).entityManager = mockEM;

      const topManager = makeEntity(PersonEntity, {
        user: makeEntity(UserEntity),
      });
      const signer = makeEntity(OrganizationSignerEntity, {
        person: makeEntity(PersonEntity, { user: makeEntity(UserEntity) }),
        poa: makeEntity(PoaEntity),
      });

      mockEM.findOne.mockResolvedValueOnce(topManager);
      mockEM.find.mockResolvedValueOnce([signer]);

      const result = await organizationsService.getSignersList(spaceId, organizationId);

      expect(mockEM.findOne).toHaveBeenCalledWith(
        PersonEntity,
        expect.objectContaining({
          where: { managedOrganizations: { id: organizationId, spaceId } },
        }),
      );
      expect(result).toHaveLength(2);
      expect(result[0]).toMatchObject({
        person: topManager,
        poa: null,
        userId: topManager.user!.id,
      });
      expect(result[1]).toMatchObject({
        person: signer.person,
        poa: signer.poa,
        userId: signer.person!.user!.id,
      });
    });

    it('Должен вернуть только подписантов, если топ-менеджер не найден', async () => {
      const mockEM = createMockEntityManager();
      (organizationsService as any).entityManager = mockEM;

      const signer = makeEntity(OrganizationSignerEntity, {
        person: makeEntity(PersonEntity, { user: makeEntity(UserEntity) }),
        poa: makeEntity(PoaEntity),
      });

      mockEM.findOne.mockResolvedValueOnce(null);
      mockEM.find.mockResolvedValueOnce([signer]);

      const result = await organizationsService.getSignersList(spaceId, organizationId);

      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({ poa: signer.poa, userId: signer.person!.user!.id });
    });
  });

  describe('[update]: Обновление организации', () => {
    it('Должен обновить организацию', async () => {
      const tx = repo.manager.getTransactionManager();

      const dto: UpdateOrganizationDto & { spaceId: string } = {
        name: 'name1',
        shortName: 'short1',
        inn: 'inn1',
        kpp: 'kpp1',
        ogrn: 'ogrn1',
        address: 'address1',
        regionCode: 'region1',
        topManagerId,
        affiliationType: AffiliationType.ALL,
        signers: [
          {
            personId: randomUUID(),
            poaId: randomUUID(),
          },
        ],
        parentId: null,
        spaceId,
      };

      tx.existsBy.mockImplementation(async (cls) => {
        if (cls === SpaceEntity) return { id: spaceId };
        return true;
      });

      tx.findOneBy.mockImplementation(async (cls) => {
        if (cls === PersonEntity) return { id: personId };
        return true;
      });

      tx.findOne.mockImplementation(async (cls, _condition) => {
        if (cls === OrganizationEntity) return { id: organizationId };
        return true;
      });

      tx.create.mockImplementation((cls, entity) => {
        return entity;
      });

      tx.save.mockImplementation(async (entity) => {
        return { id: organizationId, ...entity };
      });

      tx.find.mockImplementation(async (cls, _condition) => {
        if (cls === PersonEntity)
          return [
            {
              id: dto.signers ? dto.signers[0].personId : '',
            },
          ];
        if (cls === PoaEntity)
          return [
            {
              id: dto.signers ? dto.signers[0].poaId : '',
            },
          ];
      });

      tx.merge.mockImplementation((cls, entity1, entity2) => {
        if (cls === OrganizationEntity) return { ...entity1, ...entity2 };
      });

      await organizationsService.update(organizationId, dto);

      expect(tx.save).toHaveBeenCalledTimes(1);
      expect(tx.save).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'name1',
          shortName: 'short1',
          inn: 'inn1',
          kpp: 'kpp1',
          ogrn: 'ogrn1',
          topManagerId,
        }),
      );
    });

    it('Должен обновить интегрированную организацию', async () => {
      const dto: UpdateOrganizationDto & { spaceId: string } = {
        name: 'name1',
        shortName: 'short1',
        inn: 'inn1',
        kpp: 'kpp1',
        ogrn: 'ogrn1',
        address: 'address1',
        regionCode: 'region1',
        topManagerId,
        affiliationType: AffiliationType.ALL,
        signers: [
          {
            personId: randomUUID(),
            poaId: randomUUID(),
          },
        ],
        parentId: null,
        spaceId,
      };
      const tx = repo.manager.getTransactionManager();

      tx.findOne.mockImplementation(async (cls, _condition) => {
        if (cls === OrganizationEntity) return { id: organizationId, integrationId };
        return true;
      });

      tx.find.mockImplementation(async (cls, _condition) => {
        if (cls === PersonEntity)
          return [
            {
              id: dto.signers ? dto.signers[0].personId : '',
            },
          ];
        if (cls === PoaEntity)
          return [
            {
              id: dto.signers ? dto.signers[0].poaId : '',
            },
          ];
      });

      tx.merge.mockImplementation((cls, entity1, entity2) => {
        if (cls === OrganizationEntity) return { ...entity1, ...entity2 };
      });

      await organizationsService.update(organizationId, dto);

      expect(tx.save).toHaveBeenCalledTimes(1);
      expect(tx.save).toHaveBeenCalledWith(
        expect.not.objectContaining({
          name: 'name1',
          shortName: 'short1',
          inn: 'inn1',
          kpp: 'kpp1',
          ogrn: 'ogrn1',
          topManagerId,
        }),
      );
      expect(tx.save).toHaveBeenCalledWith(
        expect.objectContaining({
          integrationId,
        }),
      );
    });
  });
});

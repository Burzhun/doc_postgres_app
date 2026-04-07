import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectEntityManager, InjectRepository } from '@nestjs/typeorm';
import { EntityManager, ILike, In, IsNull, Not, Repository } from 'typeorm';

import { PersonEntity } from '../people/entities/person.entity';
import { PoaEntity } from '../poas/entities/poa.entity';
import { SpaceEntity } from '../spaces/entities/space.entity';

import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { OrganizationEntity } from './entities/organization.entity';
import { OrganizationSignerEntity } from './entities/organization-signer.entity';
import { IFindAllOrganizationsParams } from './interfaces/find-all-organizations-params.inteface';
import { OrganizationsErrors } from './organizations.constants';

@Injectable()
export class OrganizationsService {
  constructor(
    @InjectRepository(OrganizationEntity) private repo: Repository<OrganizationEntity>,
    @InjectEntityManager() private readonly entityManager: EntityManager,
  ) {}

  async findById(id: string, em: EntityManager = this.entityManager) {
    return em.findOne(OrganizationEntity, {
      where: { id },
      relations: {
        signers: {
          poa: true,
          person: true,
        },
        topManager: true,
      },
    });
  }

  async getChildOrganizations(id: string) {
    const [data, total] = await this.repo.findAndCount({
      where: {
        parentId: id,
      },
      relations: {
        departments: true,
      },
    });
    return { data, total };
  }

  async getSignersList(spaceId: string, id: string) {
    const topManager = await this.entityManager.findOne(PersonEntity, {
      where: { managedOrganizations: { id, spaceId } },
      relations: { user: true },
    });

    const list = await this.entityManager.find(OrganizationSignerEntity, {
      where: { organization: { id, spaceId }, person: { user: { id: Not(IsNull()) } } },
      relations: { person: { user: true }, poa: true },
    });

    const result: { person: PersonEntity; poa: PoaEntity | null; userId: string }[] = [];

    if (topManager && topManager.user) {
      result.push({ person: topManager, userId: topManager.user.id, poa: null });
    }

    result.push(
      ...list.map((item) => ({
        person: item.person!,
        poa: item.poa!,
        userId: item.person!.user!.id,
      })),
    );

    return result;
  }

  create(dto: CreateOrganizationDto & { spaceId: string }) {
    return this.repo.manager.transaction(async (em) => {
      const isSpaceExist = await em.existsBy(SpaceEntity, { id: dto.spaceId });
      if (!isSpaceExist) throw new BadRequestException(OrganizationsErrors.SPACE_NOT_FOUND);

      const signers: OrganizationSignerEntity[] = [];

      if (dto.topManagerId) {
        const managerPerson = await em.findOneBy(PersonEntity, { id: dto.topManagerId });
        if (!managerPerson) {
          throw new BadRequestException(OrganizationsErrors.TOP_MANAGER_NOT_FOUND);
        }
      }

      if (dto.signers.length) {
        const personsIds: Set<string> = new Set();
        const poasIds: Set<string> = new Set();

        for (const signer of dto.signers) {
          personsIds.add(signer.personId);
          poasIds.add(signer.poaId);
        }

        const foundPersons = await em.find(PersonEntity, {
          where: { id: In(Array.from(personsIds)) },
        });
        if (foundPersons.length !== personsIds.size) {
          throw new BadRequestException(OrganizationsErrors.PERSON_NOT_FOUND);
        }

        const foundPoas = await em.find(PoaEntity, {
          where: { id: In(Array.from(poasIds)) },
        });
        if (foundPoas.length !== poasIds.size) {
          throw new BadRequestException(OrganizationsErrors.POA_NOT_FOUND);
        }

        const poaSigners = dto.signers.map((signer) => {
          return em.create(OrganizationSignerEntity, {
            personId: signer.personId,
            poaId: signer.poaId,
          });
        });

        signers.push(...poaSigners);
      }

      const saved = await em.save(em.create(OrganizationEntity, { ...dto, signers }));

      return this.findById(saved.id, em);
    });
  }

  async update(id: string, { spaceId, ...dto }: UpdateOrganizationDto & { spaceId: string }) {
    return await this.repo.manager.transaction(async (em) => {
      const organization = await em.findOne(OrganizationEntity, {
        where: { id, spaceId },
        relations: { signers: true },
      });

      if (!organization) {
        throw new NotFoundException(OrganizationsErrors.NOT_FOUND);
      }

      let finalDto: UpdateOrganizationDto;

      // если организация интегрирована, то можем обновлять только список подписантов
      if (organization.integrationId) {
        finalDto = { signers: dto.signers };
      } else {
        finalDto = dto;
      }

      if (finalDto.topManagerId) {
        const managerPerson = await em.findOneBy(PersonEntity, {
          id: finalDto.topManagerId,
          spaceId,
        });
        if (!managerPerson) {
          throw new BadRequestException(OrganizationsErrors.TOP_MANAGER_NOT_FOUND);
        }
      }

      if (finalDto.signers) {
        const personsIds: Set<string> = new Set();
        const poasIds: Set<string> = new Set();

        for (const signer of finalDto.signers) {
          personsIds.add(signer.personId);
          poasIds.add(signer.poaId);
        }

        const foundPersons = await em.find(PersonEntity, {
          where: { id: In(Array.from(personsIds)) },
        });
        if (foundPersons.length !== personsIds.size) {
          throw new BadRequestException(OrganizationsErrors.PERSON_NOT_FOUND);
        }

        const foundPoas = await em.find(PoaEntity, {
          where: { id: In(Array.from(poasIds)) },
        });
        if (foundPoas.length !== poasIds.size) {
          throw new BadRequestException(OrganizationsErrors.POA_NOT_FOUND);
        }

        if (organization.signers?.length) {
          await em.delete(OrganizationSignerEntity, organization.signers);
        }

        organization.signers = finalDto.signers.map((s) =>
          em.create(OrganizationSignerEntity, {
            organizationId: organization.id,
            personId: s.personId,
            poaId: s.poaId,
          }),
        );

        delete finalDto.signers;
      }

      await em.save(em.merge(OrganizationEntity, organization, finalDto));

      return this.findById(id, em);
    });
  }

  async findAll(params: IFindAllOrganizationsParams) {
    const [data, total] = await this.repo.findAndCount({
      where: {
        spaceId: params.spaceId,
        name: params.name ? ILike(`%${params.name}%`) : undefined,
        inn: params.inn ? ILike(`%${params.inn}%`) : undefined,
        kpp: params.kpp ? ILike(`%${params.kpp}%`) : undefined,
        ogrn: params.ogrn ? ILike(`%${params.ogrn}%`) : undefined,
      },
      order: {
        createdAt: 'desc',
      },
      take: params.limit,
      skip: params.offset,
      relations: { topManager: true, signers: { person: true, poa: true } },
      select: {
        topManager: {
          id: true,
          firstName: true,
          lastName: true,
          patronymic: true,
          snils: true,
          inn: true,
        },
      },
    });

    return {
      data,
      total,
    };
  }
}

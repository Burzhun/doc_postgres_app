import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectEntityManager } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { MintrudDocumentTypeEntity } from 'src/domains/mintrud-documents-types/entities/mintrud-document-type.entity';
import { EntityManager, In, IsNull } from 'typeorm';

import { AstralEventsService } from '../../astral-platform/astral-events.service';
import { DepartmentEntity } from '../../domains/departments/entities/department.entity';
import { DocumentTypeEntity } from '../../domains/documents-types/entities/document-type.entity';
import { EmployeeEntity } from '../../domains/employees/entities/employee.entity';
import { OrganizationEntity } from '../../domains/organizations/entities/organization.entity';
import { PersonEntity } from '../../domains/people/entities/person.entity';
import { UpdatePersonEventDto } from '../../domains/people/events/update-person.event';
import { PositionEntity } from '../../domains/positions/entities/position.entity';
import { RouteTemplateEntity } from '../../domains/routes-templates/entities/route-template.entity';
import { SpaceEntity } from '../../domains/spaces/entities/space.entity';
import { FileEntity } from '../../files/entities/file.entity';
import { FilesService } from '../../files/files.service';
import { getFullName } from '../../shared/lib/person';

import { ActivateIntegrationDto } from './dto/activate-integration.dto';
import { Sync1cDepartmentsListItem } from './dto/sync-departments.dto';
import { Sync1cDocumentsTypesListItem } from './dto/sync-documents-types.dto';
import { Sync1cEmployeesListItem } from './dto/sync-employees.dto';
import { Sync1cOrganizationsListItem } from './dto/sync-organizations.dto';
import { Sync1cPeopleListItem } from './dto/sync-people.dto';
import { Sync1cPositionsListItem } from './dto/sync-positions.dto';
import { IntegrationEntity, IntegrationType } from './entities/integration.entity';
import { Sync1cEventEntity } from './entities/sync-1c-event.entity';
import { SyncResultResponse } from './responses/sync-result.response';

@Injectable()
export class Sync1cService {
  private readonly logger = new Logger(Sync1cService.name);

  constructor(
    @InjectEntityManager() private readonly entityManager: EntityManager,
    private readonly filesService: FilesService,
    private readonly astralEventsService: AstralEventsService,
  ) {}

  async generateApiKey(spaceId: string) {
    const space = await this.entityManager.findOne(SpaceEntity, {
      where: { id: spaceId },
      relations: {
        integration: true,
      },
    });
    if (!space) {
      throw new NotFoundException('Не найдено пространство с указанным id: ' + spaceId);
    }

    const newKey = randomUUID() as string;

    const integration =
      space.integration ??
      this.entityManager.create(IntegrationEntity, {
        spaceId: space.id,
        type: IntegrationType.Sync1C,
      });

    integration.apiKey = newKey;
    integration.updatedAt = new Date();

    await this.entityManager.save(integration);

    return integration.apiKey;
  }

  syncPositions(
    spaceId: string,
    items: Sync1cPositionsListItem[],
  ): Promise<{ created: number; updated: number }> {
    return this.entityManager.transaction(async (em) => {
      const externalIds = items.map((i) => i.id);
      // достаём существующие
      const existing = await em.find(PositionEntity, { where: { externalId: In(externalIds) } });
      const map = new Map(existing.map((e) => [e.externalId, e]));

      const toCreate: PositionEntity[] = [];
      const toUpdate: PositionEntity[] = [];

      for (const item of items) {
        const found = map.get(item.id);
        if (found) {
          // обновляем поля
          found.name = item.name;
          toUpdate.push(found);
        } else {
          // создаём новую сущность
          const newPosition = em.create(PositionEntity, {
            externalId: item.id,
            name: item.name,
            spaceId,
          });
          toCreate.push(newPosition);
        }
      }

      if (toCreate.length) await em.save(toCreate);
      if (toUpdate.length) await em.save(toUpdate);

      return { created: toCreate.length, updated: toUpdate.length };
    });
  }

  syncDepartments(
    spaceId: string,
    items: Sync1cDepartmentsListItem[],
  ): Promise<{
    created: number;
    updated: number;
  }> {
    return this.entityManager.transaction(async (em) => {
      const extDeptIds = items.map((i) => i.id);
      const parentExtIds = items.map((i) => i.parentId).filter((p): p is string => !!p);
      const extOrgIds = items.map((i) => i.organizationId);

      // 1) Организации
      const orgs = await em.getRepository(OrganizationEntity).find({
        where: { externalId: In(extOrgIds), spaceId },
      });
      const foundOrgs = new Set(orgs.map((o) => o.externalId));
      const missingOrgs = [...new Set(extOrgIds)].filter((id) => !foundOrgs.has(id));
      if (missingOrgs.length) {
        throw new BadRequestException(`Не найдены организации с id: ${missingOrgs.join(', ')}`);
      }
      const orgMap = new Map(orgs.map((o) => [o.externalId, o.id]));

      // 2) Независимые родители
      const independentParents = [
        ...new Set(parentExtIds.filter((id) => !extDeptIds.includes(id))),
      ];
      const loadedParents = independentParents.length
        ? await em.getRepository(DepartmentEntity).find({
            where: { externalId: In(independentParents) },
          })
        : [];
      const loadedParentExt = new Set(loadedParents.map((d) => d.externalId!));
      const missingParents = independentParents.filter((id) => !loadedParentExt.has(id));
      if (missingParents.length) {
        const missingParentNames = items
          .filter((item) => item.parentId && missingParents.includes(item.parentId))
          .map((item) => `${item.name} (${item.parentId})`)
          .join(', ');
        throw new BadRequestException(`Не найдены родительские отделы: ${missingParentNames}`);
      }

      // 3) Существующие департаменты
      const existing = await em.getRepository(DepartmentEntity).find({
        where: { externalId: In(extDeptIds) },
      });
      const deptMap = new Map<string, DepartmentEntity>(
        [...existing, ...loadedParents].map((d) => [d.externalId!, d]),
      );

      // 4) Итеративный sync по уровням
      const processedExt = new Set<string>(loadedParentExt);
      let processedCount = 0;
      let createdCount = 0;
      let updatedCount = 0;

      while (processedCount < items.length) {
        const batchCreate: DepartmentEntity[] = [];
        const batchUpdate: DepartmentEntity[] = [];

        for (const item of items) {
          if (processedExt.has(item.id)) continue;
          if (item.parentId && !processedExt.has(item.parentId)) continue;

          const orgId = orgMap.get(item.organizationId)!;
          const parentRec = item.parentId ? deptMap.get(item.parentId)! : null;
          const parentId = parentRec ? parentRec.id : null;

          const exist = deptMap.get(item.id);
          if (exist) {
            exist.name = item.name;
            exist.closed = item.closed;
            exist.organizationId = orgId;
            exist.parentId = parentId;
            batchUpdate.push(exist);
          } else {
            const newDept = em.getRepository(DepartmentEntity).create({
              externalId: item.id,
              name: item.name,
              closed: item.closed,
              organizationId: orgId,
              parentId,
            });
            batchCreate.push(newDept);
            deptMap.set(item.id, newDept);
          }
        }

        if (!batchCreate.length && !batchUpdate.length) {
          throw new BadRequestException('Обнаружен цикл в иерархии отделов');
        }

        if (batchCreate.length) {
          await em.getRepository(DepartmentEntity).save(batchCreate);
          createdCount += batchCreate.length;
        }
        if (batchUpdate.length) {
          await em.getRepository(DepartmentEntity).save(batchUpdate);
          updatedCount += batchUpdate.length;
        }

        for (const d of [...batchCreate, ...batchUpdate]) {
          processedExt.add(d.externalId!);
          processedCount++;
        }
      }

      return { created: createdCount, updated: updatedCount };
    });
  }

  async syncOrganizations(
    spaceId: string,
    items: Sync1cOrganizationsListItem[],
  ): Promise<{
    created: number;
    updated: number;
  }> {
    return this.entityManager.transaction(async (em) => {
      const integration = await em.findOneBy(IntegrationEntity, { spaceId });
      if (!integration) {
        throw new BadRequestException('Интеграция не найдена в пространстве ' + spaceId);
      }

      const result: SyncResultResponse = { created: 0, updated: 0 };

      if (items.length === 0) {
        return result;
      }

      // Получаем все externalId из запроса
      const externalIds = items.map((item) => item.id);

      // Получаем все существующие организации одним запросом
      const existingOrganizations = await em.find(OrganizationEntity, {
        where: { externalId: In(externalIds), spaceId },
      });

      // Создаем карту существующих организаций для быстрого доступа
      const existingOrganizationsMap = new Map<string, OrganizationEntity>();
      existingOrganizations.forEach((org) => {
        existingOrganizationsMap.set(org.externalId!, org);
      });

      // 1. Проверка существования всех parentId в БД
      const allParentIds = items
        .filter((item) => !!item.parentId)
        .map((item) => item.parentId as string);

      // Исключаем parentId, которые есть в текущем списке для синхронизации
      const externalParentIds = allParentIds.filter((id) => !externalIds.includes(id));

      if (externalParentIds.length > 0) {
        const existingParents = await em.find(OrganizationEntity, {
          where: { externalId: In(externalParentIds), spaceId },
        });

        const existingParentIds = existingParents.map((parent) => parent.externalId);
        const missingParentIds = externalParentIds.filter((id) => !existingParentIds.includes(id));

        if (missingParentIds.length > 0) {
          throw new BadRequestException(
            `Не найдены родительские организации с id: ${missingParentIds.join(', ')}`,
          );
        }
      }

      // 2. Проверка циклов в иерархии организаций
      const checkCycles = (organizations: Sync1cOrganizationsListItem[]) => {
        // Строим карту зависимостей
        const parentMap = new Map<string, string | null>();
        organizations.forEach((org) => {
          parentMap.set(org.id, org.parentId ?? null);
        });

        // Проверяем каждую организацию на наличие цикла
        for (const startId of parentMap.keys()) {
          const visited = new Set<string>();
          let currentId: string | null = startId;

          while (currentId !== null) {
            if (visited.has(currentId)) {
              const cycleOrganizations = [...visited]
                .concat(currentId)
                .map((id) => organizations.find((org) => org.id === id)?.name)
                .filter(Boolean)
                .join(', ');
              throw new BadRequestException(
                'Обнаружен цикл в иерархии организаций: ' + cycleOrganizations,
              );
            }

            visited.add(currentId);
            currentId = parentMap.get(currentId) || null;
          }
        }
      };

      checkCycles(items);

      // 3. Получаем все topManagerId и проверяем их существование
      const topManagerIds = items
        .filter((item) => !!item.topManagerId)
        .map((item) => item.topManagerId as string);

      if (topManagerIds.length > 0) {
        const topManagers = await em.find(PersonEntity, {
          where: { externalId: In(topManagerIds), spaceId },
        });

        // Проверяем, что все запрошенные менеджеры найдены
        const foundManagerIds = topManagers.map((manager) => manager.externalId);
        const missingManagerIds = topManagerIds.filter((id) => !foundManagerIds.includes(id));

        if (missingManagerIds.length > 0) {
          throw new BadRequestException(
            `Не найдены физ. лица с id: ${missingManagerIds.join(', ')}`,
          );
        }

        // Карта менеджеров для быстрого доступа
        const topManagersMap = new Map<string, PersonEntity>();
        topManagers.forEach((manager) => {
          topManagersMap.set(manager.externalId!, manager);
        });

        // Строим граф зависимостей между организациями
        const dependencyGraph = new Map<string, string[]>();
        const organizations = new Map<string, Sync1cOrganizationsListItem>();

        // Заполняем граф и карту организаций
        items.forEach((item) => {
          organizations.set(item.id, item);
          dependencyGraph.set(item.id, []);
        });

        // Добавляем зависимости
        items.forEach((item) => {
          if (item.parentId) {
            const childrenList = dependencyGraph.get(item.parentId) || [];
            childrenList.push(item.id);
            dependencyGraph.set(item.parentId, childrenList);
          }
        });

        // Находим организации без родителей (корни)
        const rootOrganizations = items.filter((item) => !item.parentId);

        // Массивы для хранения организаций для создания и обновления
        const toCreate: OrganizationEntity[] = [];
        const toUpdate: OrganizationEntity[] = [];

        // Функция для обработки организаций с учетом порядка зависимостей
        const processOrganizationHierarchy = async (
          externalId: string,
          processed = new Set<string>(),
        ): Promise<void> => {
          // Если организация уже обработана, пропускаем
          if (processed.has(externalId)) {
            return;
          }

          const dto = organizations.get(externalId);
          if (!dto) {
            return;
          }

          // Находим существующую организацию или создаем новую
          const existingOrg = existingOrganizationsMap.get(externalId);
          const topManager = dto.topManagerId ? topManagersMap.get(dto.topManagerId) || null : null;

          // Получаем родительскую организацию, если есть
          let parent = null;
          if (dto.parentId) {
            // Проверяем, есть ли родитель в текущем пакете синхронизации
            if (organizations.has(dto.parentId)) {
              parent = existingOrganizationsMap.get(dto.parentId);

              // Если родителя нет в карте, возможно, мы его еще не создали
              // В этом случае мы должны сначала обработать родителя
              if (!parent && !processed.has(dto.parentId)) {
                await processOrganizationHierarchy(dto.parentId, processed);
                // Теперь родитель должен быть в карте existingOrganizationsMap
                parent = existingOrganizationsMap.get(dto.parentId);
              }
            } else {
              // Если родителя нет в текущем пакете, находим его в БД
              parent = await em.findOne(OrganizationEntity, {
                where: { externalId: dto.parentId, spaceId },
              });
            }
          }

          if (existingOrg) {
            // Обновляем существующую организацию
            existingOrg.name = dto.name;
            existingOrg.shortName = dto.shortName;
            existingOrg.inn = dto.inn;
            existingOrg.kpp = dto.kpp;
            existingOrg.ogrn = dto.ogrn;
            existingOrg.topManager = topManager;
            existingOrg.parent = parent;
            existingOrg.address = dto.address;
            existingOrg.regionCode = dto.regionCode;

            toUpdate.push(existingOrg);
            result.updated++;
          } else {
            // Создаем новую организацию
            const newOrganization = em.create(OrganizationEntity, {
              spaceId,
              externalId: dto.id,
              name: dto.name,
              shortName: dto.shortName,
              inn: dto.inn,
              kpp: dto.kpp,
              ogrn: dto.ogrn,
              address: dto.address,
              regionCode: dto.regionCode,
              topManager,
              parent,
              // сразу активируем интеграцию при создании
              integrationId: integration.id,
            });

            toCreate.push(newOrganization);
            result.created++;

            // Добавляем новую организацию в карту для дальнейших ссылок
            existingOrganizationsMap.set(dto.id, newOrganization);
          }

          // Отмечаем как обработанную
          processed.add(externalId);

          // Рекурсивно обрабатываем дочерние организации
          const children = dependencyGraph.get(externalId) || [];
          for (const childId of children) {
            await processOrganizationHierarchy(childId, processed);
          }
        };

        // Обрабатываем все корневые организации
        const processed = new Set<string>();
        for (const rootOrg of rootOrganizations) {
          await processOrganizationHierarchy(rootOrg.id, processed);
        }

        // Обрабатываем все оставшиеся организации, которые могут быть в циклических зависимостях
        for (const orgId of organizations.keys()) {
          if (!processed.has(orgId)) {
            await processOrganizationHierarchy(orgId, processed);
          }
        }

        // Выполняем массовое создание и обновление
        if (toCreate.length > 0) {
          await em.save(OrganizationEntity, toCreate);
        }

        if (toUpdate.length > 0) {
          await em.save(OrganizationEntity, toUpdate);
        }
      } else {
        // Если нет менеджеров, обрабатываем только организации
        const { created, updated } = await this.processOrganizationsWithoutManagers(
          em,
          items,
          existingOrganizationsMap,
          spaceId,
          integration.id,
        );

        result.created = created;
        result.updated = updated;
      }

      return result;
    });
  }

  async updateOrganizationIntegration(
    spaceId: string,
    { activate, deactivate }: ActivateIntegrationDto,
  ) {
    return this.entityManager.transaction(async (em) => {
      const integration = await em.findOneBy(IntegrationEntity, { spaceId });
      if (!integration) {
        throw new BadRequestException('Интеграция не найдена в пространстве ' + spaceId);
      }

      await em.update(
        OrganizationEntity,
        { externalId: In(activate), spaceId },
        { integrationId: integration.id },
      );

      await em.update(
        OrganizationEntity,
        { externalId: In(deactivate), spaceId },
        { integrationId: null },
      );
    });
  }

  private async processOrganizationsWithoutManagers(
    em: EntityManager,
    items: Sync1cOrganizationsListItem[],
    existingOrganizationsMap: Map<string, OrganizationEntity>,
    spaceId: string,
    integrationId: string,
  ): Promise<{ created: number; updated: number }> {
    const result = { created: 0, updated: 0 };
    const toCreate: OrganizationEntity[] = [];
    const toUpdate: OrganizationEntity[] = [];

    // Строим граф зависимостей между организациями
    const dependencyGraph = new Map<string, string[]>();
    const organizations = new Map<string, Sync1cOrganizationsListItem>();

    // Заполняем граф и карту организаций
    items.forEach((item) => {
      organizations.set(item.id, item);
      dependencyGraph.set(item.id, []);
    });

    // Добавляем зависимости
    items.forEach((item) => {
      if (item.parentId) {
        const childrenList = dependencyGraph.get(item.parentId) || [];
        childrenList.push(item.id);
        dependencyGraph.set(item.parentId, childrenList);
      }
    });

    // Находим организации без родителей (корни)
    const rootOrganizations = items.filter((item) => !item.parentId);

    // Функция для обработки организаций с учетом порядка зависимостей
    const processOrganizationHierarchy = async (
      externalId: string,
      processed = new Set<string>(),
    ): Promise<void> => {
      // Если организация уже обработана, пропускаем
      if (processed.has(externalId)) {
        return;
      }

      const dto = organizations.get(externalId);
      if (!dto) {
        return;
      }

      // Находим существующую организацию или создаем новую
      const existingOrg = existingOrganizationsMap.get(externalId);

      // Получаем родительскую организацию, если есть
      let parent = null;
      if (dto.parentId) {
        // Проверяем, есть ли родитель в текущем пакете синхронизации
        if (organizations.has(dto.parentId)) {
          parent = existingOrganizationsMap.get(dto.parentId);

          // Если родителя нет в карте, возможно, мы его еще не создали
          // В этом случае мы должны сначала обработать родителя
          if (!parent && !processed.has(dto.parentId)) {
            await processOrganizationHierarchy(dto.parentId, processed);
            // Теперь родитель должен быть в карте existingOrganizationsMap
            parent = existingOrganizationsMap.get(dto.parentId);
          }
        } else {
          // Если родителя нет в текущем пакете, находим его в БД
          parent = await em.findOne(OrganizationEntity, {
            where: { externalId: dto.parentId, spaceId },
          });
        }
      }

      if (existingOrg) {
        // Обновляем существующую организацию
        existingOrg.name = dto.name;
        existingOrg.shortName = dto.shortName;
        existingOrg.inn = dto.inn;
        existingOrg.kpp = dto.kpp;
        existingOrg.ogrn = dto.ogrn;
        existingOrg.parent = parent;
        existingOrg.address = dto.address;
        existingOrg.regionCode = dto.regionCode;

        toUpdate.push(existingOrg);
        result.updated++;
      } else {
        // Создаем новую организацию
        const newOrganization = em.create(OrganizationEntity, {
          spaceId,
          externalId: dto.id,
          name: dto.name,
          shortName: dto.shortName,
          inn: dto.inn,
          kpp: dto.kpp,
          ogrn: dto.ogrn,
          address: dto.address,
          regionCode: dto.regionCode,
          parent,
          // сразу активируем интеграцию при создании
          integrationId,
        });

        toCreate.push(newOrganization);
        result.created++;

        // Добавляем новую организацию в карту для дальнейших ссылок
        existingOrganizationsMap.set(dto.id, newOrganization);
      }

      // Отмечаем как обработанную
      processed.add(externalId);

      // Рекурсивно обрабатываем дочерние организации
      const children = dependencyGraph.get(externalId) || [];
      for (const childId of children) {
        await processOrganizationHierarchy(childId, processed);
      }
    };

    // Обрабатываем все корневые организации
    const processed = new Set<string>();
    for (const rootOrg of rootOrganizations) {
      await processOrganizationHierarchy(rootOrg.id, processed);
    }

    // Обрабатываем все оставшиеся организации, которые могут быть в циклических зависимостях
    for (const orgId of organizations.keys()) {
      if (!processed.has(orgId)) {
        await processOrganizationHierarchy(orgId, processed);
      }
    }

    // Выполняем массовое создание и обновление
    if (toCreate.length > 0) {
      await em.save(OrganizationEntity, toCreate);
    }

    if (toUpdate.length > 0) {
      await em.save(OrganizationEntity, toUpdate);
    }

    return result;
  }

  async syncPeople(
    spaceId: string,
    items: Sync1cPeopleListItem[],
  ): Promise<{
    created: number;
    updated: number;
  }> {
    const toUpdate: PersonEntity[] = [];
    const emailUpdated: Record<string, boolean> = {};
    const phoneUpdated: Record<string, boolean> = {};
    // Выполняем синхронизацию в рамках одной транзакции
    const { created, updated } = await this.entityManager.transaction(async (em) => {
      let created = 0;
      let updated = 0;

      if (!items.length) {
        return { created, updated };
      }

      // Получаем все externalIds из входящих данных
      const externalIds = items.map((item) => item.id);

      // Находим все существующие записи по externalIds
      const existingPersons = await em.find(PersonEntity, {
        where: { externalId: In(externalIds), spaceId },
        relations: {
          nqesCertificates: true,
        },
      });

      const existingPersonsMap = new Map(
        existingPersons.map((person) => [person.externalId, person]),
      );

      const existingPersonsInn = await em.find(PersonEntity, {
        where: items.map((item) => ({
          inn: item.inn,
          snils: item.snils,
          externalId: IsNull(),
          spaceId,
        })),
        relations: {
          nqesCertificates: true,
        },
      });

      existingPersonsInn.forEach((person) => {
        const item = items.find((item) => item.inn === person.inn && item.snils === person.snils);
        if (item && !existingPersonsMap.has(item.id)) existingPersonsMap.set(item.id, person);
      });

      const toCreate: PersonEntity[] = [];

      // Обрабатываем каждый элемент из входящего списка
      for (const item of items) {
        const existingPerson = existingPersonsMap.get(item.id);

        if (existingPerson) {
          emailUpdated[existingPerson.id] = existingPerson.email !== item.email;
          phoneUpdated[existingPerson.id] = existingPerson.phoneNumber !== item.phoneNumber;
          existingPerson.externalId = item.id;
          existingPerson.firstName = item.firstName;
          existingPerson.lastName = item.lastName;
          existingPerson.patronymic = item.patronymic ?? null;
          existingPerson.phoneNumber = item.phoneNumber ?? null;
          existingPerson.email = item.email ?? null;
          existingPerson.passportSeries = item.passportSeries;
          existingPerson.passportNumber = item.passportNumber;
          existingPerson.inn = item.inn;
          existingPerson.snils = item.snils;
          existingPerson.gender = item.gender ?? null;
          existingPerson.birthDate = new Date(item.birthDate);
          existingPerson.issuer = item.issuer;
          existingPerson.issueDate = new Date(item.issueDate);
          existingPerson.departmentCode = item.departmentCode;
          existingPerson.birthPlace = item.birthPlace;

          toUpdate.push(existingPerson);
        } else {
          const newPerson = new PersonEntity();
          newPerson.externalId = item.id;
          newPerson.firstName = item.firstName;
          newPerson.lastName = item.lastName;
          newPerson.patronymic = item.patronymic ?? null;
          newPerson.phoneNumber = item.phoneNumber;
          newPerson.email = item.email;
          newPerson.passportSeries = item.passportSeries;
          newPerson.passportNumber = item.passportNumber;
          newPerson.inn = item.inn;
          newPerson.snils = item.snils;
          newPerson.gender = item.gender ?? null;
          newPerson.birthDate = new Date(item.birthDate);
          newPerson.issuer = item.issuer;
          newPerson.issueDate = new Date(item.issueDate);
          newPerson.departmentCode = item.departmentCode;
          newPerson.birthPlace = item.birthPlace;
          newPerson.spaceId = spaceId;

          toCreate.push(newPerson);
        }
      }

      if (toCreate.length > 0) {
        await em.save(PersonEntity, toCreate);
        created = toCreate.length;
      }

      if (toUpdate.length > 0) {
        await em.save(PersonEntity, toUpdate);
        updated = toUpdate.length;
      }

      return { created, updated };
    });

    for (const updatedPerson of toUpdate) {
      const isEmailChanged = emailUpdated[updatedPerson.id];
      const isPhoneChanged = phoneUpdated[updatedPerson.id];
      const needToSendEvent =
        updatedPerson.nqesAbonentId &&
        (isEmailChanged || isPhoneChanged) &&
        updatedPerson.nqesCertificates?.length;

      if (needToSendEvent) {
        const holderId = updatedPerson.nqesCertificates![0].holderId;

        const requestEvent = await this.astralEventsService.publishEvent(
          new UpdatePersonEventDto({
            abonentId: updatedPerson.nqesAbonentId!,
            holderId,
            phoneNumber:
              isPhoneChanged && updatedPerson.phoneNumber ? updatedPerson.phoneNumber : undefined,
            email: isEmailChanged && updatedPerson.email ? updatedPerson.email : undefined,
          }),
        );

        if (!requestEvent || !requestEvent.id) {
          this.logger.error(
            `Не удалось отправить событие редактирования абонента ${updatedPerson.email} ${getFullName(updatedPerson)}`,
          );
        }
      }
    }

    return { created, updated };
  }

  async syncEmployees(
    spaceId: string,
    items: Sync1cEmployeesListItem[],
  ): Promise<{
    created: number;
    updated: number;
  }> {
    // Извлечение всех идентификаторов из входных данных
    const organizationIds = [...new Set(items.map((item) => item.organizationId))];
    const departmentIds = [...new Set(items.map((item) => item.departmentId))];
    const positionIds = [...new Set(items.map((item) => item.positionId))];
    const personIds = [...new Set(items.map((item) => item.personId))];
    const employeeIds = [...new Set(items.map((item) => item.id))];

    return await this.entityManager.transaction(async (em) => {
      // Получение организаций и построение карты externalId -> id
      const organizations = await em.find(OrganizationEntity, {
        where: { externalId: In(organizationIds), spaceId },
        select: ['id', 'externalId'],
      });

      const organizationMap = new Map(organizations.map((org) => [org.externalId, org.id]));

      const missingOrganizationIds = organizationIds.filter((id) => !organizationMap.has(id));
      if (missingOrganizationIds.length > 0) {
        throw new BadRequestException(
          `Организации с id: ${missingOrganizationIds.join(', ')} не найдены`,
        );
      }

      // Получение отделов и построение карты externalId -> id
      const departments = await em.find(DepartmentEntity, {
        where: { externalId: In(departmentIds), organization: { spaceId } },
        select: ['id', 'externalId'],
      });

      const departmentMap = new Map(departments.map((dep) => [dep.externalId, dep.id]));

      const missingDepartmentIds = departmentIds.filter((id) => !departmentMap.has(id));
      if (missingDepartmentIds.length > 0) {
        throw new BadRequestException(`Отделы с id: ${missingDepartmentIds.join(', ')} не найдены`);
      }

      // Получение должностей и построение карты externalId -> id
      const positions = await em.find(PositionEntity, {
        where: { externalId: In(positionIds), spaceId },
        select: ['id', 'externalId'],
      });

      const positionMap = new Map(positions.map((pos) => [pos.externalId, pos.id]));

      const missingPositionIds = positionIds.filter((id) => !positionMap.has(id));
      if (missingPositionIds.length > 0) {
        throw new BadRequestException(
          `Должности с id: ${missingPositionIds.join(', ')} не найдены`,
        );
      }

      // Получение физических лиц и построение карты externalId -> id
      const persons = await em.find(PersonEntity, {
        where: { externalId: In(personIds), spaceId },
        select: ['id', 'externalId'],
      });

      const personMap = new Map(persons.map((person) => [person.externalId, person.id]));

      const missingPersonIds = personIds.filter((id) => !personMap.has(id));
      if (missingPersonIds.length > 0) {
        throw new BadRequestException(
          `Физические лица с externalId: ${missingPersonIds.join(', ')} не найдены`,
        );
      }

      // Получение существующих сотрудников
      const existingEmployees = await em.find(EmployeeEntity, {
        where: { externalId: In(employeeIds), person: { spaceId } },
      });

      const existingEmployeeMap = new Map(
        existingEmployees.map((employee) => [employee.externalId, employee]),
      );

      const toCreate: EmployeeEntity[] = [];
      const toUpdate: EmployeeEntity[] = [];

      for (const item of items) {
        const existingEmployee = existingEmployeeMap.get(item.id);

        if (existingEmployee) {
          existingEmployee.organizationId = organizationMap.get(item.organizationId)!;
          existingEmployee.departmentId = departmentMap.get(item.departmentId)!;
          existingEmployee.positionId = positionMap.get(item.positionId)!;
          existingEmployee.personId = personMap.get(item.personId)!;
          existingEmployee.dismissedDate = item.dismissedDate ?? null;
          existingEmployee.employmentDate = item.employmentDate ?? null;

          toUpdate.push(existingEmployee);
        } else {
          const newEmployee = new EmployeeEntity();
          newEmployee.externalId = item.id;
          newEmployee.organizationId = organizationMap.get(item.organizationId)!;
          newEmployee.departmentId = departmentMap.get(item.departmentId)!;
          newEmployee.positionId = positionMap.get(item.positionId)!;
          newEmployee.personId = personMap.get(item.personId)!;
          newEmployee.dismissedDate = item.dismissedDate ?? null;
          newEmployee.employmentDate = item.employmentDate ?? null;

          toCreate.push(newEmployee);
        }
      }

      let created = 0;
      let updated = 0;

      if (toCreate.length > 0) {
        await em.save(EmployeeEntity, toCreate);
        created = toCreate.length;
      }

      if (toUpdate.length > 0) {
        await em.save(EmployeeEntity, toUpdate);
        updated = toUpdate.length;
      }

      return { created, updated };
    });
  }

  async syncDocumentsTypes(
    spaceId: string,
    items: Sync1cDocumentsTypesListItem[],
  ): Promise<{ created: number; updated: number }> {
    return await this.entityManager.transaction(async (em) => {
      let created = 0;
      let updated = 0;

      const clientMintrudTypesIds = [...new Set(items.map((item) => item.mintrudCodeId))];

      const mintrudTypes = await em.find(MintrudDocumentTypeEntity, {
        where: { id: In(clientMintrudTypesIds) },
      });
      const foundMintrudTypesIds = [...new Set(mintrudTypes.map((e) => e.id))];
      if (clientMintrudTypesIds.length !== foundMintrudTypesIds.length) {
        const notFoundIds = clientMintrudTypesIds.filter(
          (id) => !foundMintrudTypesIds.includes(id),
        );

        throw new BadRequestException(`Коды минтруда с id: ${notFoundIds.join(', ')} не найдены`);
      }

      const clientDefaultRoutesTemplatesIds = items
        .map((e) => e.defaultRouteTemplateId)
        .filter((id): id is string => !!id);

      const foundRoutesTemplates = await em.find(RouteTemplateEntity, {
        where: { id: In(clientDefaultRoutesTemplatesIds) },
      });
      const foundRoutesTemplatesIds = foundRoutesTemplates.map((e) => e.id);

      if (clientDefaultRoutesTemplatesIds.length !== foundRoutesTemplatesIds.length) {
        const notFoundIds = clientDefaultRoutesTemplatesIds.filter(
          (id) => !foundRoutesTemplatesIds.includes(id),
        );

        throw new BadRequestException(`Маршруты с id: ${notFoundIds.join(', ')} не найдены`);
      }

      const externalIds = items.filter((item) => item.id !== null).map((item) => item.id as string);

      const existingDocumentsTypes = await em.find(DocumentTypeEntity, {
        where: {
          externalId: In(externalIds),
          spaceId,
        },
      });

      const existingDocumentsTypesMap = new Map<string, DocumentTypeEntity>();
      existingDocumentsTypes.forEach((doc) => {
        if (doc.externalId) {
          existingDocumentsTypesMap.set(doc.externalId, doc);
        }
      });
      const missingDocumentTypeIds = externalIds.filter((id) => !existingDocumentsTypesMap.has(id));
      if (missingDocumentTypeIds.length) {
        const missingDocumentTypes = missingDocumentTypeIds
          .map((id) => items.find((t) => t.id === id))
          .filter(Boolean)
          .map((item) => `${item?.name} (${item?.id})`);
        throw new BadRequestException(`Типы документов не найдены: ${missingDocumentTypes}`);
      }

      const typesToCreate: Partial<DocumentTypeEntity>[] = [];
      const typesToUpdate: { entity: DocumentTypeEntity; data: Partial<DocumentTypeEntity> }[] = [];

      for (const item of items) {
        const mintrudType = mintrudTypes.find((e) => item.mintrudCodeId === e.id)!;

        const typeData: Partial<DocumentTypeEntity> = {
          name: item.name,
          visible: item.visible,
          mintrudDocumentTypeId: mintrudType.id,
          signingByEmployeeSesEnabled: mintrudType.signingByEmployeeSesEnabled,
          substitutorCreationHintEnabled: mintrudType.substitutorCreationHintEnabled,
          defaultRouteTemplateId: item.defaultRouteTemplateId,
        };

        if (item.id && existingDocumentsTypesMap.has(item.id)) {
          const existingType = existingDocumentsTypesMap.get(item.id)!;
          typesToUpdate.push({
            entity: existingType,
            data: typeData,
          });
        } else {
          // Создаем новый документ
          typesToCreate.push({
            ...typeData,
            externalId: item.id,
            spaceId,
          });
        }
      }

      if (typesToCreate.length > 0) {
        const insertResult = await em
          .createQueryBuilder()
          .insert()
          .into(DocumentTypeEntity)
          .values(typesToCreate)
          .execute();

        created = insertResult.identifiers.length;
      }

      if (typesToUpdate.length > 0) {
        const documentsToSave = typesToUpdate.map(({ entity, data }) => ({
          ...entity,
          ...data,
        }));

        await em.save(DocumentTypeEntity, documentsToSave);
        updated = typesToUpdate.length;
      }

      return { created, updated };
    });
  }

  async getDocumentsTypes(spaceId: string) {
    const result = await this.entityManager.find(DocumentTypeEntity, {
      where: { spaceId: spaceId },
      relations: {
        mintrudDocumentType: true,
      },
    });

    return result.map((e) => ({
      id: e.externalId,
      externalId: e.id,
      name: e.name,
      visible: e.visible,
      code: e.mintrudDocumentType!.code,
      mintrudCodeId: e.mintrudDocumentType!.id,
      defaultRouteTemplateId: e.defaultRouteTemplateId,
    }));
  }

  async getRoutesTemplates(spaceId: string) {
    return this.entityManager.find(RouteTemplateEntity, {
      where: { spaceId },
      relations: { stages: true },
      order: { stages: { order: 'ASC' } },
    });
  }

  async getMintrudCodes() {
    return this.entityManager.find(MintrudDocumentTypeEntity, {
      order: {
        code: 'asc',
      },
    });
  }

  async getUnconfirmedEvents(spaceId: string) {
    return this.entityManager.find(Sync1cEventEntity, {
      where: {
        spaceId,
        confirmedAt: IsNull(),
      },
      select: ['id', 'type', 'payload', 'createdAt'],
      order: {
        createdAt: 'ASC',
      },
    });
  }

  async confirmEvents(spaceId: string, eventIds: string[]) {
    if (!eventIds.length) return 0;

    const result = await this.entityManager.update(
      Sync1cEventEntity,
      {
        id: In(eventIds),
        spaceId,
        confirmedAt: IsNull(),
      },
      {
        confirmedAt: new Date(),
      },
    );

    return result.affected || 0;
  }

  async uploadBase64File(base64String: string, filename: string): Promise<FileEntity> {
    const buffer = Buffer.from(base64String, 'base64');
    const response = await this.filesService.uploadFileAsBuffer(
      buffer,
      filename,
      'application/pdf',
      this.entityManager,
    );

    return response;
  }
}

import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, EntityManager, In, IsNull, MoreThan, MoreThanOrEqual, Repository } from 'typeorm';

import { Sync1cEventEntity } from '../../integrations/sync-1c/entities/sync-1c-event.entity';
import {
  Sync1cEventApplicationCompleted,
  Sync1cEventDocumentCompleted,
} from '../../integrations/sync-1c/sync-1c.events';
import { MailService } from '../../mail/mail.service';
import { formatDate } from '../../shared/lib/dates';
import { getFullName } from '../../shared/lib/person';
import { isDocumentEntity } from '../../shared/lib/typeguards';
import { ApplicationEntity } from '../applications/entities/application.entity';
import { CreateDocumentStageFrom1cDto } from '../documents/dto/create-document-1c.dto';
import {
  CreateRouteStageFromTemplateDto,
  DocumentStageType,
} from '../documents/dto/create-documents-group.dto';
import { DocumentEntity, DocumentStatus } from '../documents/entities/document.entity';
import { EmployeeEntity } from '../employees/entities/employee.entity';
import { OrganizationEntity } from '../organizations/entities/organization.entity';
import { OrganizationSignerEntity } from '../organizations/entities/organization-signer.entity';
import { PersonEntity } from '../people/entities/person.entity';
import { ProductionCalendarService } from '../production-calendars/production-calendars.service';
import { RouteTemplateEntity } from '../routes-templates/entities/route-template.entity';
import {
  StageActionType,
  StageCompleteCondition,
  StageDeadlineType,
  StageSigningType,
  StageType,
} from '../routes-templates/entities/stage-template.entity';
import { UserEntity } from '../users/entities/user.entity';
import { UserRole } from '../users/users.constants';

import { CreateRouteStageDto } from './dto/create-route-stage.dto';
import { UpdateRouteStageDto } from './dto/update-route-stage.dto';
import { ParticipantEntity, ParticipantStageSigningType } from './entities/participant.entity';
import { RouteEntity } from './entities/route.entity';
import { StageEntity } from './entities/stage.entity';
import { RouteErrors } from './routes.constats';

type CreateRouteDtoBase = {
  routeTemplateId: string;
  stages: CreateRouteStageFromTemplateDto[];
  em: EntityManager;
};

export type CreateDocumentRouteDto = CreateRouteDtoBase & {
  document: DocumentEntity;
};

export type CreateApplicationRouteDto = CreateRouteDtoBase & {
  application: ApplicationEntity;
};

const isDocumentDto = (
  dto: CreateApplicationRouteDto | CreateDocumentRouteDto,
): dto is CreateDocumentRouteDto => 'document' in dto;

type HandleStageType = StageActionType | 'reject';

export const typeToParticipantField = {
  [StageActionType.SIGNING]: 'signedAt',
  [StageActionType.APPROVING]: 'approvedAt',
  [StageActionType.REVIEW]: 'reviewedAt',
  [StageActionType.PROCESSING]: 'processedAt',
  [StageActionType.RECEIVING]: 'seenAt',
  reject: 'rejectedAt',
} as const;

export type CreateRouteStageTemplate = {
  order: number;
  completeCondition: StageCompleteCondition | null;
  responsibleEnabled: boolean;
  canDeleteBeforeStageCompleted: boolean;
  type: StageType;
  actionType: StageActionType;
  signingType: StageSigningType | null;
  placeholder: string | null;
  multipleSigners: boolean;
  participantsIds: string[];
  deadlineType?: StageDeadlineType | null;
  deadlineDate?: Date | null;
  deadlineDays?: number | null;
};

@Injectable()
export class RoutesService {
  private readonly logger = new Logger(RoutesService.name);

  constructor(
    private mailService: MailService,
    private configService: ConfigService,
    private productionCalendarService: ProductionCalendarService,

    @InjectRepository(StageEntity)
    private stagesRepo: Repository<StageEntity>,
  ) {}

  async _createRoute(
    document: DocumentEntity | ApplicationEntity,
    stagesTemplates: CreateRouteStageTemplate[],
    em: EntityManager,
  ) {
    const stages: StageEntity[] = [];

    // формируем этапы маршрута по шаблону
    for (const stageTemplate of stagesTemplates) {
      const participants: ParticipantEntity[] = [];

      // если тип этапа CREATOR – добавляем в участников пользователя, которого достаем
      // из creatorId документа или employeeId заявления
      if (stageTemplate.type === StageType.CREATOR) {
        const user = await em.findOne(
          UserEntity,
          isDocumentEntity(document)
            ? {
                where: { personId: document.creatorId, isActive: true },
                relations: { person: true },
              }
            : { where: { person: { employees: { id: document.employeeId } }, isActive: true } },
        );

        if (!user) {
          throw new BadRequestException(
            `Не найден аккаунт создателя ${isDocumentEntity(document) ? 'документа' : 'заявления'}`,
          );
        }

        participants.push(em.create(ParticipantEntity, { userId: user.id }));
      } else if (stageTemplate.type === StageType.SELECTABLE) {
        // Если тип этапа SELECTABLE – добавляем переданных с фронта участников
        participants.push(
          ...stageTemplate.participantsIds.map((userId) =>
            em.create(ParticipantEntity, { userId }),
          ),
        );
      } else if (stageTemplate.type === StageType.HR) {
        // Если тип этапа HR – проверяем, что у участников есть роль кадровика и добавляем в список
        for (const userId of stageTemplate.participantsIds) {
          const isExists = await em.existsBy(UserEntity, {
            id: userId,
            role: UserRole.HR,
            isActive: true,
          });
          if (!isExists)
            throw new BadRequestException(`Не существует аккаунта кадровика с id: ${userId}`);
          participants.push(em.create(ParticipantEntity, { userId }));
        }
      } else if (stageTemplate.type === StageType.EMPLOYER) {
        // Если тип этапа EMPLOYER – проверяем, что у участников есть роль руководителя и добавляем в список
        for (const userId of stageTemplate.participantsIds) {
          const isExists = await em.existsBy(UserEntity, {
            id: userId,
            role: UserRole.MANAGER,
            isActive: true,
          });
          if (!isExists)
            throw new BadRequestException(`Не существует аккаунта руководителя с id: ${userId}`);
          participants.push(em.create(ParticipantEntity, { userId }));
        }
      }

      // иначе остается тип RESPONSIBLE
      // при создании маршрута никаких участников здесь не добавляется
      // потому что он определится и добавится при проходе по маршруту

      stages.push(
        em.create(StageEntity, {
          order: stageTemplate.order,
          completeCondition: stageTemplate.completeCondition,
          responsibleEnabled: stageTemplate.responsibleEnabled,
          canDeleteBeforeStageCompleted: stageTemplate.canDeleteBeforeStageCompleted,
          type: stageTemplate.type,
          actionType: stageTemplate.actionType,
          signingType: stageTemplate.signingType,
          placeholder: stageTemplate.placeholder,
          multipleSigners: stageTemplate.multipleSigners,
          deadlineType: stageTemplate.deadlineType ?? null,
          deadlineDate: stageTemplate.deadlineDate ?? null,
          deadlineDays: stageTemplate.deadlineDays ?? null,
          participants,
        }),
      );
    }

    return stages;
  }

  async createStages(
    document: DocumentEntity | ApplicationEntity,
    stagesTemplates: CreateRouteStageTemplate[],
    em: EntityManager,
    orderStart = 0,
  ) {
    const stages: StageEntity[] = [];

    // формируем этапы маршрута по шаблону
    for (const stageTemplate of stagesTemplates) {
      const participants: ParticipantEntity[] = [];

      // если тип этапа CREATOR – добавляем в участников пользователя, которого достаем
      // из creatorId документа или employeeId заявления
      if (stageTemplate.type === StageType.CREATOR) {
        const user = await em.findOne(
          UserEntity,
          isDocumentEntity(document)
            ? {
                where: { personId: document.creatorId, isActive: true },
                relations: { person: true },
              }
            : { where: { person: { employees: { id: document.employeeId } }, isActive: true } },
        );

        if (!user) {
          throw new BadRequestException(
            `Не найден аккаунт создателя ${isDocumentEntity(document) ? 'документа' : 'заявления'}`,
          );
        }

        participants.push(em.create(ParticipantEntity, { userId: user.id }));
      } else if (stageTemplate.type === StageType.SELECTABLE) {
        // Если тип этапа SELECTABLE – добавляем переданных с фронта участников
        participants.push(
          ...stageTemplate.participantsIds.map((userId) =>
            em.create(ParticipantEntity, { userId }),
          ),
        );
      } else if (stageTemplate.type === StageType.HR) {
        // Если тип этапа HR – проверяем, что у участников есть роль кадровика и добавляем в список
        for (const userId of stageTemplate.participantsIds) {
          const isExists = await em.existsBy(UserEntity, {
            id: userId,
            role: UserRole.HR,
            isActive: true,
          });
          if (!isExists)
            throw new BadRequestException(`Не существует аккаунта кадровика с id: ${userId}`);
          participants.push(em.create(ParticipantEntity, { userId }));
        }
      } else if (stageTemplate.type === StageType.EMPLOYER) {
        // Если тип этапа EMPLOYER – проверяем, что участник – лицо, действующее без доверенности от организации
        // либо находится в списке подписантов организации

        const organizationId = isDocumentEntity(document)
          ? document.organizationId
          : document.employee!.organizationId;

        // Проверяем, что физ. лицо есть
        for (const userId of stageTemplate.participantsIds) {
          const person = await em.findOne(PersonEntity, {
            where: { user: { id: userId } },
          });
          if (!person) {
            throw new BadRequestException(`Не найден сотрудник c id: ${userId}`);
          }

          // Проверяем, что это либо лицо, действующее без доверенности
          const isTopManager = await em.existsBy(OrganizationEntity, {
            id: organizationId,
            topManagerId: person.id,
          });
          if (isTopManager) {
            participants.push(em.create(ParticipantEntity, { userId }));
            continue;
          }

          // проверяем, что физ. лицо находится в списке подписантов организации
          const isSigner = await em.existsBy(OrganizationSignerEntity, {
            organizationId,
            personId: person.id,
          });
          if (!isSigner) {
            throw new BadRequestException(
              `Сотрудник "${getFullName(person)}" не числится в списке подписантов организации`,
            );
          }

          participants.push(em.create(ParticipantEntity, { userId }));
        }
      }

      // иначе остается тип RESPONSIBLE
      // при создании маршрута никаких участников здесь не добавляется
      // потому что он определится и добавится при проходе по маршруту
      stages.push(
        em.create(StageEntity, {
          order: stageTemplate.order + orderStart,
          completeCondition: stageTemplate.completeCondition,
          responsibleEnabled: stageTemplate.responsibleEnabled,
          canDeleteBeforeStageCompleted: stageTemplate.canDeleteBeforeStageCompleted,
          type: stageTemplate.type,
          actionType: stageTemplate.actionType,
          signingType: stageTemplate.signingType,
          placeholder: stageTemplate.placeholder,
          multipleSigners: stageTemplate.multipleSigners,
          deadlineType: stageTemplate.deadlineType ?? null,
          deadlineDate: stageTemplate.deadlineDate ?? null,
          deadlineDays: stageTemplate.deadlineDays ?? null,
          participants,
        }),
      );
    }

    return stages;
  }

  async createApplicationStages(
    document: DocumentEntity | ApplicationEntity,
    stagesTemplates: CreateRouteStageTemplate[],
    userId: string,
    em: EntityManager,
  ) {
    const stages: StageEntity[] = [];

    stages.push(
      em.create(StageEntity, {
        order: 1,
        completeCondition: null,
        responsibleEnabled: false,
        canDeleteBeforeStageCompleted: false,
        type: StageType.CREATOR,
        actionType: StageActionType.SIGNING,
        signingType: StageSigningType.CLOUD_NQES,
        placeholder: null,
        multipleSigners: false,
        participants: [em.create(ParticipantEntity, { userId })],
      }),
    );
    return stages.concat(await this.createStages(document, stagesTemplates, em, 1));
  }

  async createRouteFromTemplate(
    dto: CreateDocumentRouteDto | CreateApplicationRouteDto,
    userId?: string,
  ) {
    const { em, routeTemplateId, stages: clientStages } = dto;

    // подгружаем шаблон маршрута
    const routeTemplate = await em.findOne(RouteTemplateEntity, {
      where: { id: routeTemplateId },
      relations: {
        stages: true,
      },
    });
    if (!routeTemplate) throw new BadRequestException(RouteErrors.TEMPLATE_NOT_FOUND);

    const stagesTemplates: CreateRouteStageTemplate[] = [];

    for (const stageTemplate of routeTemplate.stages!) {
      const clientStage = clientStages.find((s) => s.templateId === stageTemplate.id);
      if (!clientStage) throw new BadRequestException(RouteErrors.INCORRECT_STAGES_LIST);

      const participantsList = (await this.getStageParticipantsList(clientStage, em)) as string[];

      stagesTemplates.push({
        ...stageTemplate,
        participantsIds: participantsList,
        deadlineDate: stageTemplate.deadlineDate,
        deadlineType: stageTemplate.deadlineType,
        deadlineDays: stageTemplate.deadlineDays,
      });
    }

    const stages = isDocumentDto(dto)
      ? await this.createStages(dto.document, stagesTemplates, em)
      : await this.createApplicationStages(dto.application, stagesTemplates, userId || '', em);

    // возвращаем сущность маршрута (без сохранения, для каскадного сохранения из документа)
    return em.create(RouteEntity, {
      templateId: routeTemplateId,
      documentId: isDocumentDto(dto) ? dto.document.id : undefined,
      applicationId: isDocumentDto(dto) ? undefined : dto.application.id,
      stages,
    });
  }

  async findRouteById(id: string, em: EntityManager) {
    const route = await em.findOne(RouteEntity, {
      where: { id },
      relations: {
        stages: {
          participants: true,
        },
      },
      order: {
        stages: {
          order: 'ASC',
        },
      },
    });
    if (!route) throw new BadRequestException(RouteErrors.ROUTE_NOT_FOUND);
    return route;
  }

  checkRouteStage(route: RouteEntity, stage?: StageEntity) {
    if (stage?.completedAt || stage?.rejectedAt)
      throw new BadRequestException(RouteErrors.UPDATE_COMPLETED_STAGE);
    if (route.document?.rejectedAt) throw new BadRequestException(RouteErrors.DOCUMENT_REJECTED);
    if (route.application?.rejectedAt)
      throw new BadRequestException(RouteErrors.APPLICATION_REJECTED);
  }

  async generateStageParticipants(
    stage: StageEntity,
    participantsIds: string[],
    em: EntityManager,
  ) {
    const participants: ParticipantEntity[] = [];
    const document = stage.route?.document ?? stage.route?.application;
    if (!document) throw new BadRequestException(RouteErrors.DOCUMENT_NOT_FOUND);

    // если тип этапа CREATOR – добавляем в участников пользователя, которого достаем
    // из creatorId документа или employeeId заявления
    if (stage.type === StageType.CREATOR) {
      const user = await em.findOne(
        UserEntity,
        isDocumentEntity(document)
          ? {
              where: { personId: document.creatorId, isActive: true },
              relations: { person: true },
            }
          : { where: { person: { employees: { id: document.employeeId } }, isActive: true } },
      );

      if (!user) {
        throw new BadRequestException(
          `Не найден аккаунт создателя ${isDocumentEntity(document) ? 'документа' : 'заявления'}`,
        );
      }

      participants.push(em.create(ParticipantEntity, { userId: user.id, stageId: stage.id }));
    } else if (stage.type === StageType.SELECTABLE) {
      // Если тип этапа SELECTABLE – добавляем переданных с фронта участников
      participants.push(
        ...participantsIds.map((userId) => {
          return em.create(ParticipantEntity, { userId, stageId: stage.id });
        }),
      );
    } else if (stage.type === StageType.HR) {
      // Если тип этапа HR – проверяем, что у участников есть роль кадровика и добавляем в список
      for (const userId of participantsIds) {
        const isExists = await em.existsBy(UserEntity, {
          id: userId,
          role: UserRole.HR,
          isActive: true,
        });
        if (!isExists)
          throw new BadRequestException(`Не существует аккаунта кадровика с id: ${userId}`);
        participants.push(em.create(ParticipantEntity, { userId, stageId: stage.id }));
      }
    } else if (stage.type === StageType.EMPLOYER) {
      // Если тип этапа EMPLOYER – проверяем, что участник – лицо, действующее без доверенности от организации
      // либо находится в списке подписантов организации

      const organizationId = isDocumentEntity(document)
        ? document.organizationId
        : document.employee!.organizationId;

      // Проверяем, что физ. лицо есть
      for (const userId of participantsIds) {
        const person = await em.findOne(PersonEntity, {
          where: { user: { id: userId } },
        });
        if (!person) {
          throw new BadRequestException(`Не найден сотрудник c id: ${userId}`);
        }

        // Проверяем, что это либо лицо, действующее без доверенности
        const isTopManager = await em.existsBy(OrganizationEntity, {
          id: organizationId,
          topManagerId: person.id,
        });
        if (isTopManager) {
          participants.push(em.create(ParticipantEntity, { userId, stageId: stage.id }));
          continue;
        }

        // проверяем, что физ. лицо находится в списке подписантов организации
        const isSigner = await em.existsBy(OrganizationSignerEntity, {
          organizationId,
          personId: person.id,
        });
        if (!isSigner) {
          throw new BadRequestException(
            `Сотрудник "${getFullName(person)}" не числится в списке подписантов организации`,
          );
        }

        participants.push(em.create(ParticipantEntity, { userId, stageId: stage.id }));
      }
    }
    return participants;
  }

  async updateRouteStage(routeId: string, id: string, dto: UpdateRouteStageDto) {
    return this.stagesRepo.manager.transaction(async (em) => {
      const stage = await em.findOne(StageEntity, {
        where: { id, routeId },
        relations: {
          route: {
            document: {
              organization: true,
            },
            application: true,
          },
          participants: true,
        },
      });
      if (!stage) throw new BadRequestException(RouteErrors.STAGE_NOT_FOUND);
      if (!stage.route) throw new BadRequestException(RouteErrors.ROUTE_NOT_FOUND);

      this.checkRouteStage(stage.route, stage);

      if (dto.order && dto.order !== stage.order) {
        const stagesNumber = await em.countBy(StageEntity, { routeId });
        if (dto.order > stagesNumber)
          throw new BadRequestException(RouteErrors.STAGE_ORDER_INCORRECT);
        if (dto.order > stage.order) {
          const nextStages = await em.find(StageEntity, {
            where: {
              routeId,
              order: Between(stage.order + 1, dto.order),
            },
            select: {
              id: true,
              order: true,
              startedAt: true,
            },
          });
          if (nextStages?.length) {
            if (stage.startedAt) {
              stage.startedAt = null;
              nextStages[0].startedAt = new Date();
            }
            nextStages.forEach((stage) => {
              stage.order--;
            });
            await em.save(nextStages);
          }
        } else {
          const nextStages = await em.find(StageEntity, {
            where: {
              routeId,
              order: Between(dto.order, stage.order - 1),
            },
            select: {
              id: true,
              order: true,
              startedAt: true,
              completedAt: true,
            },
          });
          if (nextStages?.length) {
            if (nextStages[0].completedAt)
              throw new BadRequestException(RouteErrors.UPDATE_COMPLETED_STAGE);
            if (nextStages[0].startedAt) {
              stage.startedAt = new Date();
              nextStages[0].startedAt = null;
            }
            nextStages.forEach((stage) => {
              stage.order++;
            });
            await em.save(nextStages);
          }
        }
      }

      const merged = em.merge(StageEntity, stage, dto);

      const deadlineFieldUpdated =
        dto.deadlineType !== undefined ||
        dto.deadlineDate !== undefined ||
        dto.deadlineDays !== undefined;

      if (deadlineFieldUpdated && stage.route.document) {
        merged.deadlineNotifiedAt = null;
        merged.overdueNotifiedAt = null;
        if (merged.startedAt) {
          await this.calculateStageDeadline(
            merged,
            merged.startedAt,
            stage.route.document.organization,
          );
        } else {
          merged.deadlineAt = null;
        }
      }

      const newStage = await em.save(merged);
      const participants = await this.generateStageParticipants(
        newStage,
        dto.participantsIds || [],
        em,
      );
      await em.delete(ParticipantEntity, { stageId: stage.id });
      await em.save(participants);
      return await this.findRouteById(routeId, em);
    });
  }

  async addRouteStage(routeId: string, dto: CreateRouteStageDto) {
    return this.stagesRepo.manager.transaction(async (em) => {
      const stagesNumber = await em.countBy(StageEntity, { routeId });
      if (dto.order > stagesNumber + 1)
        throw new BadRequestException(RouteErrors.INCORRECT_STAGES_LIST);
      const route = await em.findOne(RouteEntity, {
        where: { id: routeId },
        relations: {
          document: true,
          application: true,
        },
      });
      if (!route) throw new BadRequestException(RouteErrors.ROUTE_NOT_FOUND);
      if (route?.document?.flowCompletedAt || route?.application?.flowCompletedAt)
        throw new BadRequestException(RouteErrors.ROUTE_COMPLETED);

      const newStage = em.create(StageEntity, { ...dto, routeId, route, order: dto.order });
      if (dto.order <= stagesNumber) {
        const nextStages = await em.find(StageEntity, {
          where: {
            routeId: routeId,
            order: MoreThanOrEqual(dto.order),
          },
          select: {
            id: true,
            order: true,
            startedAt: true,
          },
          order: {
            order: 'ASC',
          },
        });
        if (nextStages?.length) {
          this.checkRouteStage(route, nextStages[0]);
          if (nextStages[0].startedAt) {
            nextStages[0].startedAt = null;
            newStage.startedAt = new Date();
          }
          nextStages.forEach((stage) => {
            stage.order++;
          });
          await em.save(nextStages);
        }
      } else {
        this.checkRouteStage(route);
        const prevStage = await em.findOne(StageEntity, {
          where: {
            routeId: routeId,
            order: stagesNumber,
          },
          select: {
            id: true,
            order: true,
            completedAt: true,
          },
        });
        if (prevStage?.completedAt) newStage.startedAt = new Date();
      }

      newStage.participants = await this.generateStageParticipants(
        newStage,
        dto.participantsIds || [],
        em,
      );
      await em.save(newStage);
      return await this.findRouteById(routeId, em);
    });
  }

  async deleteRouteStage(routeId: string, id: string) {
    return this.stagesRepo.manager.transaction(async (em) => {
      const stage = await em.findOne(StageEntity, {
        where: { id, routeId },
        relations: {
          route: {
            document: true,
            application: true,
          },
        },
      });
      if (!stage) throw new BadRequestException(RouteErrors.STAGE_NOT_FOUND);
      if (!stage.route) throw new BadRequestException(RouteErrors.ROUTE_NOT_FOUND);
      this.checkRouteStage(stage.route, stage);

      const stagesNumber = await em.countBy(StageEntity, { routeId });
      if (stagesNumber === 1) throw new BadRequestException(RouteErrors.CANT_DELETE_ALL_STAGES);

      await em.delete(ParticipantEntity, { stageId: id });
      await em.delete(StageEntity, { id });

      const nextStages = await em.find(StageEntity, {
        where: {
          routeId,
          order: MoreThan(stage.order),
        },
        select: {
          id: true,
          order: true,
        },
      });
      if (nextStages?.length) {
        if (stage.startedAt) {
          nextStages[0].startedAt = new Date();
        }
        nextStages.forEach((stage) => {
          stage.order--;
        });
        await em.save(nextStages);
      }
      return await this.findRouteById(routeId, em);
    });
  }

  async completeRoute(id: string) {
    const stage = await this.stagesRepo.findOne({
      where: { routeId: id },
      relations: {
        route: {
          document: true,
          application: true,
        },
      },
      order: {
        order: 'DESC',
      },
    });
    if (!stage) throw new BadRequestException(RouteErrors.STAGE_NOT_FOUND);
    if (!stage.route) throw new BadRequestException(RouteErrors.ROUTE_NOT_FOUND);
    const document = stage.route.document ?? stage.route.application;
    if (!document) throw new BadRequestException(RouteErrors.DOCUMENT_NOT_FOUND);
    if (document.flowCompletedAt) throw new BadRequestException(RouteErrors.ROUTE_COMPLETED);

    if (!stage.completedAt) throw new BadRequestException(RouteErrors.ROUTE_NOT_COMPLETED);
    document.flowCompletedAt = new Date();
    this.stagesRepo.manager.save(document);
  }

  async createAnnulingDocumentRoute(
    document: DocumentEntity,
    participants: ParticipantEntity[],
    em: EntityManager,
  ) {
    const stagesTemplates: CreateRouteStageTemplate[] = [];
    participants.forEach((p, i) => {
      stagesTemplates.push({
        order: i,
        completeCondition: null,
        responsibleEnabled: false,
        canDeleteBeforeStageCompleted: false,
        type: StageType.SELECTABLE,
        actionType: StageActionType.SIGNING,
        signingType: p.signingType as unknown as StageSigningType,
        placeholder: null,
        multipleSigners: false,
        participantsIds: [p.userId],
      });
    });
    const stages = await this._createRoute(document, stagesTemplates, em);
    return em.create(RouteEntity, {
      templateId: null,
      documentId: document.id,
      applicationId: undefined,
      stages,
    });
  }

  async createDocumentRouteFromSync1c(
    document: DocumentEntity,
    clientStages: CreateDocumentStageFrom1cDto[],
    em: EntityManager,
  ) {
    const clientStagesMapped: CreateDocumentStageFrom1cDto[] = [];

    for (const stage of clientStages) {
      const promises = stage.participantsIds.map((externalId) => {
        return em.findOneBy(UserEntity, {
          person: {
            externalId,
          },
          spaceId: document.spaceId,
        });
      });

      const result = await Promise.allSettled(promises);
      const participants = result.map((r) => {
        if (r.status === 'rejected' || !r.value) {
          throw new BadRequestException(
            `Ошибка при назначении участников на этапе №${stage.order}`,
          );
        } else {
          return r.value.id;
        }
      });
      clientStagesMapped.push({ ...stage, participantsIds: participants });
    }

    const stages = await this.createStages(
      document,
      clientStagesMapped.map((stage) => ({
        ...stage,
        deadlineDate: stage.deadlineDate ? new Date(stage.deadlineDate) : null,
      })),
      em,
    );

    // возвращаем сущность маршрута (без сохранения, для каскадного сохранения из документа)
    return em.create(RouteEntity, {
      documentId: document.id,
      applicationId: undefined,
      stages,
    });
  }

  private getCurrentStage(entity: DocumentEntity | ApplicationEntity) {
    if (!entity.route?.stages) throw new InternalServerErrorException('not defined route stages');
    if (entity.deletedAt) return null;

    const stages = entity.route.stages.sort((a, b) => a.order - b.order);

    if (entity instanceof DocumentEntity) {
      if (!entity.flowStartedAt || entity.flowCompletedAt) {
        return null;
      }

      return stages.find((stage) => stage.startedAt && !stage.completedAt) ?? null;
    } else {
      if (entity.flowCompletedAt) {
        return null;
      }

      return stages.find((stage) => stage.startedAt && !stage.completedAt) ?? null;
    }
  }

  private getNextStage(
    entity: DocumentEntity | ApplicationEntity,
    stage: StageEntity,
  ): StageEntity | null {
    if (!entity.route?.stages) throw new InternalServerErrorException('failed to get next stage');

    return entity.route.stages.find((s) => s.order === stage.order + 1) ?? null;
  }

  private checkIfStageCompleted(stage: StageEntity) {
    const completeCondition = stage.completeCondition ?? StageCompleteCondition.ALL;

    if (completeCondition === StageCompleteCondition.ANY) {
      return stage.participants?.some((p) => !!p[typeToParticipantField[stage.actionType]]);
    }

    return !stage.participants?.some((p) => !p[typeToParticipantField[stage.actionType]]);
  }

  /**
   * Завершает переданный этап. Если он был последним и весь маршрут завершен – возвращает true,
   * иначе false.
   *
   * @param entity Сущность документа или заявления
   * @param stage Сущность этапа
   * @param date Дата (опционально)
   */
  async completeStage(
    entity: DocumentEntity | ApplicationEntity,
    stage: StageEntity,
    date?: Date,
  ): Promise<boolean> {
    const now = date ?? new Date();

    // проставляем время завершения
    stage.completedAt = now;

    // находим следующий этап
    const nextStage = this.getNextStage(entity, stage);

    // если нет следующего (текущий был последний)
    if (!nextStage) {
      // проставляем завершение флоу в документ
      entity.flowCompletedAt = now;
      if (entity instanceof DocumentEntity) {
        entity.status = DocumentStatus.COMPLETED;
      }

      return true;
    } else {
      this.sendStageNotifications(entity, nextStage);
      // иначе – начинаем следующий этап (проставляем время начала)
      nextStage.startedAt = now;
      // рассчитываем дедлайн следующего этапа
      if (isDocumentEntity(entity))
        await this.calculateStageDeadline(nextStage, now, entity.organization);
      return false;
    }
  }

  async calculateStageDeadline(
    stage: StageEntity,
    startedAt: Date,
    organization: OrganizationEntity,
  ): Promise<void> {
    if (!stage.deadlineType) return;

    if (stage.deadlineType === StageDeadlineType.FIXED_DATE) {
      stage.deadlineAt = stage.deadlineDate;
      return;
    }

    if (stage.deadlineType === StageDeadlineType.WORKING_DAYS) {
      try {
        const regionId = organization.regionCode ? parseInt(organization.regionCode) : 0;
        const result = await this.productionCalendarService.getPeriodEnd(
          formatDate(startedAt),
          stage.deadlineDays!,
          regionId,
        );
        stage.deadlineAt = result[0] ? new Date(result[0].date) : null;
      } catch (e) {
        this.logger.error(
          'Не удалось рассчитать дедлайн этапа через производственный календарь',
          e,
        );
        stage.deadlineAt = null;
      }
    }
  }

  async handleCurrentStage(
    entity: DocumentEntity | ApplicationEntity,
    userId: string,
    type: HandleStageType,
    em: EntityManager,
    signType?: ParticipantStageSigningType,
  ) {
    const stage = this.getCurrentStage(entity);
    if (!stage) throw new BadRequestException(RouteErrors.STAGE_NOT_DEFINED);

    // проверяем, есть ли переданный userId в списке участников
    // если проставляется ответственный, то этого участника не должно быть, поэтому пропускаем проверку
    const participantIdx = stage.participants.findIndex((p) => p.userId === userId);
    if (participantIdx === -1) throw new BadRequestException('not in participants list');

    // если в результате действия только проставляется время просмотра и оно уже выставлено,
    // прерываем выполнение, т. к. этап на этом точно не завершится
    if (typeToParticipantField[type] === 'seenAt' && !!stage.participants[participantIdx].seenAt) {
      return;
    }

    const now = new Date();

    const toUpdate: Partial<ParticipantEntity> = {
      [typeToParticipantField[type]]: type === 'reject' ? entity.rejectedAt! : now,
    };
    if (signType) toUpdate['signingType'] = signType;

    em.merge(ParticipantEntity, stage.participants[participantIdx], toUpdate);

    const isResponsibleAlreadyWasSet = !!entity.responsibleId;
    const isResponsibleRequired = stage.responsibleEnabled;
    const needToWaitForResponsibleSet = isResponsibleRequired && !isResponsibleAlreadyWasSet;

    // если этап завершен и нет необходимости ждать назначения ответственного
    // потому что он либо не требуется на текущем этапе, либо уже был выставлен
    if (!needToWaitForResponsibleSet && type !== 'reject' && this.checkIfStageCompleted(stage)) {
      const routeCompleted = await this.completeStage(entity, stage, now);

      // при завершении маршрута по документу из внешней системы, сохраняем событие об этом
      if (isDocumentEntity(entity)) {
        if (entity.externalId && routeCompleted)
          await em.save(
            Sync1cEventEntity,
            new Sync1cEventDocumentCompleted(entity.spaceId, entity.externalId),
          );
      } else {
        if (routeCompleted && entity.flowCompletedAt) {
          const employee = await em.findOne(EmployeeEntity, {
            where: {
              id: entity.employeeId,
            },
            relations: {
              organization: true,
              department: true,
              person: true,
            },
          });
          if (employee && employee?.organization?.integrationId !== null)
            await em.save(Sync1cEventEntity, new Sync1cEventApplicationCompleted(entity, employee));
        }
      }
    }

    // иначе ждем либо завершения основного действия, либо выставления ответственного

    // обновляем инстанс документа/заявления
    // сохранятся все обновления в роуте, этапах и участниках,
    // т. к. в сущностях выставлены { cascade: true }
    await em.save(entity);
  }

  async handleSetResponsible(
    entity: DocumentEntity | ApplicationEntity,
    userId: string,
    em: EntityManager,
  ) {
    const stage = this.getCurrentStage(entity);
    if (!stage) throw new BadRequestException(RouteErrors.STAGE_NOT_DEFINED);

    if (!stage.responsibleEnabled) {
      throw new BadRequestException(RouteErrors.RESPONSIBLE_NOT_ALLOWED);
    }

    // проставляем ответственного как участника во все соответствующие этапы
    entity.route!.stages!.forEach((stage) => {
      if (stage.type === StageType.RESPONSIBLE) {
        stage.participants.push(em.create(ParticipantEntity, { userId }));
      }
    });

    // если до проставления ответственного уже было завершено основное действие
    // завершаем этап
    if (this.checkIfStageCompleted(stage)) {
      await this.completeStage(entity, stage);
    }
    // иначе ждем завершения основного действия (здесь ничего не делаем)

    // обновляем инстанс документа/заявления
    // сохранятся все обновления в роуте, этапах и участниках,
    // т. к. в сущностях выставлены { cascade: true }
    await em.save(entity);
  }

  async sendStageNotifications(entity: DocumentEntity | ApplicationEntity, stage: StageEntity) {
    const notificationsEnabled = this.configService.get('ROUTE_NOTIFICATIONS_ENABLED');
    if (notificationsEnabled === 'false') return;
    const isDocument = isDocumentEntity(entity);
    let message: string = '';
    switch (stage.actionType) {
      case StageActionType.APPROVING:
        message = `От Вас ожидается согласование ${isDocument ? 'документа' : 'заявления'}`;
        break;
      case StageActionType.PROCESSING:
        message = `От Вас ожидается обработка ${isDocument ? 'документа' : 'заявления'}`;
        break;
      case StageActionType.RECEIVING:
        message = `От Вас ожидается просмотр ${isDocument ? 'документа' : 'заявления'}`;
        break;
      case StageActionType.REVIEW:
        message = `От Вас ожидается ознакомление с ${isDocument ? 'документом' : 'заявлением'}`;
        break;
      case StageActionType.SIGNING:
        message = `От Вас ожидается подпись ${isDocument ? 'документа' : 'заявления'}`;
        break;
      default:
        break;
    }
    if (!message) return;
    const link = `${this.configService.get<string>('FRONTEND_HOST')!}/${isDocument ? 'documents' : 'applications'}/${entity.id}`;
    for (const p of stage.participants) {
      const email = p.user?.person?.email || p.user?.hiringCandidate?.email;
      if (email) {
        this.mailService.sendMail({
          to: email,
          subject: 'Необходимо действие в КЭДО',
          text:
            `${message} \n\n` +
            `Ссылка для перехода к ${isDocument ? 'документу' : 'заявлению'}: ${link}`,
        });
      }
    }
  }

  async getStageParticipantsList(stage: CreateRouteStageFromTemplateDto, em: EntityManager) {
    switch (stage.participantSelect) {
      case DocumentStageType.PERSON:
        return stage.participants;
      case DocumentStageType.ORGANIZATION: {
        const currentDate = new Date();
        const employees = await em.find(EmployeeEntity, {
          where: [
            {
              organizationId: stage.participants[0],
              dismissedDate: MoreThan(currentDate),
            },
            {
              organizationId: stage.participants[0],
              dismissedDate: IsNull(),
            },
          ],
          relations: {
            person: {
              user: true,
            },
          },
        });
        const usersList = employees.map((e) => e.person?.user?.id).filter(Boolean);
        if (!usersList.length) throw new BadRequestException(RouteErrors.NO_EMPLOYEES);
        return usersList;
      }
      case DocumentStageType.DEPARTMENTS: {
        const currentDate = new Date();
        const employees = await em.find(EmployeeEntity, {
          where: [
            {
              departmentId: In(stage.participants),
              dismissedDate: MoreThan(currentDate),
            },
            {
              departmentId: In(stage.participants),
              dismissedDate: IsNull(),
            },
          ],
          relations: {
            person: {
              user: true,
            },
          },
        });
        const usersList = employees.map((e) => e.person?.user?.id).filter(Boolean);
        if (!usersList.length) throw new BadRequestException(RouteErrors.DEPARTMENT_NO_EMPLOYEES);
        return usersList;
      }
      default:
        return stage.participants;
    }
  }
}

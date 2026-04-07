import {
  BadRequestException,
  forwardRef,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import dayjs from 'dayjs';
import { AsyncZippable, zip } from 'fflate';
import { EntityManager, In, Repository, SelectQueryBuilder } from 'typeorm';

import { FileEntity } from '../../files/entities/file.entity';
import { FilesService } from '../../files/files.service';
import { Sync1cEventEntity } from '../../integrations/sync-1c/entities/sync-1c-event.entity';
import { Sync1cEventDocumentRejected } from '../../integrations/sync-1c/sync-1c.events';
import { PdfService } from '../../pdf/pdf.service';
import { applyDeepStringFilter } from '../../shared/db/deep-string-filter';
import { formatDate, formatDatetime } from '../../shared/lib/dates';
import { mimeTypes } from '../../shared/lib/files';
import { getFullName } from '../../shared/lib/person';
import { intersection } from '../../shared/lib/sets';
import { TemplaterService } from '../../templater/templater.service';
import { CommentsService } from '../comments/comments.service';
import { DocumentTypeEntity } from '../documents-types/entities/document-type.entity';
import { NqesSignatureEntity } from '../nqes/entities/nqes-signature.entity';
import { NqesService } from '../nqes/nqes.service';
import { OrganizationEntity } from '../organizations/entities/organization.entity';
import { PersonEntity } from '../people/entities/person.entity';
import { RelationsService } from '../relations/relations.service';
import { ReviewEntity } from '../reviews/entities/review.entity';
import { ReviewService } from '../reviews/review.service';
import { ParticipantStageSigningType } from '../routes/entities/participant.entity';
import { RoutesService } from '../routes/routes.service';
import { StageActionType, StageType } from '../routes-templates/entities/stage-template.entity';
import { SignQesDto } from '../signatures/dto/sign-qes.dto';
import { QesEntity } from '../signatures/entities/qes.entity';
import { SesEntity } from '../signatures/entities/ses.entity';
import { QesService } from '../signatures/qes.service';
import { SesService } from '../signatures/ses.service';
import {
  SystemTemplatesSettingsEntity,
  SystemTemplateType,
} from '../spaces/entities/system-templates-settings.entity';
import { UserEntity } from '../users/entities/user.entity';
import { UserRole } from '../users/users.constants';

import { CreateAnnulingDocumentDto } from './dto/create-annuling-document.dto';
import { CreateDocumentFrom1cDto } from './dto/create-document-1c.dto';
import {
  GetDocumentRegistryStatus,
  GetDocumentsRegistryDto,
} from './dto/get-documents-registry.dto';
import { UpdateDocumentDto } from './dto/update-document.dto';
import { DocumentEntity, DocumentStatus } from './entities/document.entity';
import { DocumentsGroupEntity } from './entities/documents-group.entity';
import {
  getDocumentSignedUsers,
  getFindManyDocumentsOptions,
  getFindOneDocumentOptions,
} from './documents.utils';

type AddCommentParams = {
  spaceId: string;
  id: string;
  personId: string;
  text: string;
};

@Injectable()
export class DocumentsService {
  constructor(
    @InjectRepository(DocumentEntity) private repo: Repository<DocumentEntity>,
    @InjectRepository(OrganizationEntity) private organizationsRepo: Repository<OrganizationEntity>,
    private commentsService: CommentsService,
    private routesService: RoutesService,
    private sesService: SesService,
    private reviewService: ReviewService,
    private qesService: QesService,
    private pdfService: PdfService,
    private filesService: FilesService,
    private templaterService: TemplaterService,
    private relationsService: RelationsService,
    @Inject(forwardRef(() => NqesService)) private readonly nqesService: NqesService,
  ) {}

  private getDocumentName(d: DocumentEntity) {
    const name = `${d.documentType.name} № ${d.number ?? 'б/н'}`;
    return name.replaceAll(' ', '_');
  }

  async createFromSync1c(spaceId: string, dto: CreateDocumentFrom1cDto) {
    return this.repo.manager.transaction(async (em) => {
      const organization = await em.findOneBy(OrganizationEntity, {
        externalId: dto.organizationId,
        spaceId,
      });
      if (!organization) {
        throw new BadRequestException('Организация не найдена');
      }

      const documentType = await em.findOneBy(DocumentTypeEntity, {
        spaceId,
        id: dto.documentTypeId,
      });
      if (!documentType) {
        throw new BadRequestException('Вид документа не найден');
      }

      const file = await em.findOneBy(FileEntity, { id: dto.fileId });
      if (!file) {
        throw new BadRequestException('Файл не найден');
      }

      const existingDocument = await em.findOneBy(DocumentEntity, {
        originalFileId: dto.fileId,
      });
      if (existingDocument) {
        throw new BadRequestException('Переданный файл уже связан с другим документом');
      }

      const creator = await em.findOneBy(PersonEntity, {
        externalId: dto.creatorId,
        spaceId,
      });
      if (!creator) {
        throw new BadRequestException('Физ. лицо, создающее документ, не найдено');
      }

      const newDocumentsGroup = em.create(DocumentsGroupEntity, {
        date: dto.date,
        organizationId: organization.id,
        name: `Документы от ${formatDate(dto.date)}`,
        spaceId,
      });

      const savedGroup = await em.save(newDocumentsGroup);

      const newDocument = em.create(DocumentEntity, {
        number: dto.number,
        externalId: dto.id,
        status: DocumentStatus.DRAFT,
        notice: dto.notice,
        date: dto.date,
        documentTypeId: documentType.id,
        organizationId: organization.id,
        creatorId: creator.id,
        originalFileId: file.id,
        printFormFileId: file.id,
        spaceId,
        groupId: savedGroup.id,
      });

      const newRoute = await this.routesService.createDocumentRouteFromSync1c(
        newDocument,
        dto.stages,
        em,
      );

      newDocument.route = newRoute;

      const saved = await em.save(newDocument);

      await this._startFlowById(spaceId, saved.id, em);
    });
  }

  async createAnnulingDocument(
    spaceId: string,
    user: UserEntity,
    documentId: string,
    dto: CreateAnnulingDocumentDto,
  ) {
    if (!user.personId) throw new BadRequestException('user.personId not defined');

    if (user.role !== UserRole.ADMIN && user.role !== UserRole.HR)
      throw new BadRequestException('Этот документ нельзя аннулировать');

    const origDocument = await this.findById(spaceId, documentId);
    if (!origDocument) throw new BadRequestException('Аннулируемый документ не найден');

    if (origDocument.annulingDocumentId) throw new BadRequestException('Документ уже аннулирован');

    if (origDocument.annuledDocumentId)
      throw new BadRequestException('Этот документ нельзя аннулировать');

    const signedParticipants = getDocumentSignedUsers(origDocument);
    if (!signedParticipants?.length) {
      throw new BadRequestException('Этот документ нельзя аннулировать');
    }

    return this.repo.manager.transaction(async (em) => {
      const documentType = await em.findOneBy(DocumentTypeEntity, {
        spaceId,
        visible: true,
        name: 'Акт об аннулировании',
      });
      if (!documentType) {
        throw new BadRequestException('Нет вида документов "Акт об аннулировании"');
      }

      const template = await em.findOne(SystemTemplatesSettingsEntity, {
        where: {
          spaceId,
          key: SystemTemplateType.ANULL_DOCUMENT_TEMPLATE,
        },
      });
      if (!template?.fileId) {
        throw new BadRequestException(
          'Не найден шаблон аннулирования документа. Добавьте в настройках системных шаблонов.',
        );
      }

      const fileData = await this.filesService.getFileById(template.fileId, em);
      const templateFileResponse = await fileData.body.transformToByteArray();
      const templateFileBuf = Buffer.from(templateFileResponse.buffer);

      const templateData = {
        object: 'Документ',
        type: 'Документ об аннулировании',
        number: origDocument.number || 'б/н',
        date: formatDate(dto.date),
        reason: dto.annulingReason,
      };
      const fillResult = await this.templaterService.fill(templateFileBuf, templateData);
      if (!fillResult.result)
        throw new InternalServerErrorException(
          `Произошла ошибка при формировании документа об аннулировании`,
        );

      const filledPdfFileBuf = await this.pdfService.convertToPdfAByBuffer(fillResult.result);
      const pdfFile = await this.filesService.uploadFileAsBuffer(
        filledPdfFileBuf,
        fileData.filename,
        mimeTypes.pdf,
        em,
      );

      const newDocumentGroup = em.create(DocumentsGroupEntity, {
        date: dto.date,
        organizationId: origDocument.organizationId,
        name: `Аннулирование от ${formatDate(new Date())}`,
        spaceId,
      });

      const newDocument = em.create(DocumentEntity, {
        number: '',
        status: DocumentStatus.DRAFT,
        notice: '',
        date: dto.date,
        documentTypeId: documentType.id,
        organizationId: origDocument.organizationId,
        creatorId: user.personId!,
        originalFileId: pdfFile.id,
        printFormFileId: pdfFile.id,
        annuledDocument: origDocument,
        spaceId,
      });
      const route = await this.routesService.createAnnulingDocumentRoute(
        newDocument,
        signedParticipants,
        em,
      );
      newDocument.route = route;

      const group = await em.save(newDocumentGroup);
      newDocument.groupId = group.id;
      const saved = await em.save(newDocument);

      origDocument.annulingReason = dto.annulingReason;
      origDocument.annulingDocument = saved;
      await em.save(origDocument);
      return this.findById(spaceId, saved.id, em);
    });
  }

  async updateInDraft(spaceId: string, id: string, dto: UpdateDocumentDto) {
    const document = await this.repo.findOneBy({ id, spaceId });
    if (!document) throw new NotFoundException();
    if (document.status !== DocumentStatus.DRAFT) throw new BadRequestException();

    if (dto.organizationId) {
      const isExists = await this.organizationsRepo.exists({
        where: { id: dto.organizationId, spaceId },
      });

      if (!isExists) throw new BadRequestException();
    }

    const saved = await this.repo.save(this.repo.merge(document, dto));

    return this.findById(spaceId, saved.id);
  }

  async updateNotice(spaceId: string, id: string, notice: string | null) {
    const document = await this.repo.findOneBy({ id, spaceId });
    if (!document) throw new NotFoundException();

    const saved = await this.repo.save(this.repo.merge(document, { notice }));

    return this.findById(spaceId, saved.id);
  }

  async findById(spaceId: string, id: string, em?: EntityManager) {
    const options = getFindOneDocumentOptions(spaceId, id);
    const document = em
      ? await em.findOne(DocumentEntity, options)
      : await this.repo.findOne(options);
    if (!document) throw new NotFoundException();

    const related = await this.relationsService.loadRelatedEntities(id, this.repo.manager);
    document.related = related;

    return document;
  }

  async findManyByIds(spaceId: string, ids: string[], em?: EntityManager) {
    if (ids.length === 0) {
      return [];
    }

    const options = getFindManyDocumentsOptions(spaceId, ids);
    return em ? await em.find(DocumentEntity, options) : await this.repo.find(options);
  }

  private createRegistryQuery(spaceId: string) {
    return this.repo
      .createQueryBuilder('docs')
      .loadRelationCountAndMap('docs.commentsCount', 'docs.comments')
      .leftJoin('docs.creator', 'cr')
      .leftJoin('docs.documentType', 'dt')
      .leftJoin('cr.employees', 'emp')
      .leftJoin('emp.position', 'pos')
      .leftJoin('docs.organization', 'org')
      .innerJoin('docs.route', 'r')
      .leftJoin('r.stages', 'st')
      .leftJoin('st.participants', 'p')
      .leftJoin('p.user', 'pu')
      .leftJoin('pu.person', 'pup')
      .where('org.space_id = :spaceId', { spaceId })
      .select([
        'docs.id',
        'docs.number',
        'docs.status',
        'docs.date',
        'docs.flowStartedAt',
        'docs.flowCompletedAt',
        'docs.rejectedAt',
        'docs.createdAt',
        'docs.deletedAt',
        'dt.id',
        'dt.name',
        'cr.id',
        'cr.firstName',
        'cr.lastName',
        'cr.patronymic',
        'emp.id',
        'pos.id',
        'pos.name',
        'org.id',
        'org.shortName',
        'r.id',
        'st.id',
        'st.actionType',
        'st.type',
        'st.startedAt',
        'st.completedAt',
        'st.order',
        'p.id',
        'p.userId',
        'p.signedAt',
        'p.approvedAt',
        'p.reviewedAt',
        'p.processedAt',
        'p.seenAt',
        'pu.id',
        'pu.role',
        'pup.firstName',
        'pup.lastName',
        'pup.patronymic',
      ]);
  }

  private async applyRegistryFilters(
    query: SelectQueryBuilder<DocumentEntity>,
    dto: GetDocumentsRegistryDto,
    userId: string,
    filterByUser?: boolean,
  ) {
    let ids: string[] | null = null;

    if (dto.status) {
      if (dto.status === GetDocumentRegistryStatus.DELETED) {
        query.withDeleted().andWhere('docs.deletedAt IS NOT NULL');
      } else if (dto.status === GetDocumentRegistryStatus.AWAITING_MY_SIGNING) {
        query
          .andWhere('docs.rejectedAt IS NULL')
          .andWhere('docs.flowCompletedAt IS NULL')
          .andWhere('st.startedAt IS NOT NULL')
          .andWhere('st.completedAt IS NULL')
          .andWhere('p.userId = :userId', { userId });
      } else {
        query.andWhere('docs.status = :status', { status: dto.status });
      }
    }

    if (dto.number) {
      query.andWhere('docs.number ILIKE :number', { number: `%${dto.number}%` });
    }

    if (dto.documentTypeId) {
      query.andWhere('docs.documentTypeId = :documentTypeId', {
        documentTypeId: dto.documentTypeId,
      });
    }

    if (dto.name) {
      applyDeepStringFilter(query, 'dt.name', dto.name);
    }

    if (dto.dateFrom) {
      query.andWhere('docs.date >= :dateFrom', { dateFrom: dto.dateFrom });
    }

    if (dto.dateTo) {
      query.andWhere('docs.date <= :dateTo', { dateTo: dto.dateTo });
    }

    if (dto.organizationId) {
      query.andWhere('docs.organizationId = :organizationId', {
        organizationId: dto.organizationId,
      });
    }

    if (dto.creatorId) {
      query.andWhere('docs.creatorId = :creatorId', { creatorId: dto.creatorId });
    }

    if (dto.hrUserId) {
      const idsToAdd = (
        await this.repo
          .createQueryBuilder('docs')
          .innerJoin('docs.route', 'r')
          .innerJoin('r.stages', 's')
          .innerJoin('s.participants', 'p')
          .select('docs.id', 'id')
          .where('s.type = :stageType', { stageType: StageType.HR })
          .andWhere('p.userId = :userId', { userId: dto.hrUserId })
          .getRawMany<{ id: string }>()
      ).map(({ id }) => id);

      if (ids) {
        ids = intersection(ids, idsToAdd);
      } else {
        ids = Array.from(new Set(idsToAdd));
      }
    }

    if (dto.managerUserId) {
      const idsToAdd = (
        await this.repo
          .createQueryBuilder('docs')
          .innerJoin('docs.route', 'r')
          .innerJoin('r.stages', 's')
          .innerJoin('s.participants', 'p')
          .select('docs.id', 'id')
          .where('s.type = :stageType', { stageType: StageType.EMPLOYER })
          .andWhere('p.userId = :userId', { userId: dto.managerUserId })
          .getRawMany<{ id: string }>()
      ).map(({ id }) => id);

      if (ids) {
        ids = intersection(ids, idsToAdd);
      } else {
        ids = Array.from(new Set(idsToAdd));
      }
    }

    if (dto.participantUserId) {
      const idsToAdd = (
        await this.repo
          .createQueryBuilder()
          .from(DocumentEntity, 'docs')
          .innerJoin('docs.route', 'r')
          .innerJoin('r.stages', 's')
          .innerJoin('s.participants', 'p')
          .select('docs.id', 'id')
          .where('s.type = :stageType', { stageType: StageType.SELECTABLE })
          .where('p.userId = :userId', { userId: dto.participantUserId })
          .getRawMany<{ id: string }>()
      ).map(({ id }) => id);

      if (ids) {
        ids = intersection(ids, idsToAdd);
      } else {
        ids = Array.from(new Set(idsToAdd));
      }
    }

    if (dto.responsibleUserId) {
      const idsToAdd = (
        await this.repo
          .createQueryBuilder()
          .from(DocumentEntity, 'docs')
          .innerJoin('docs.route', 'r')
          .innerJoin('r.stages', 's')
          .innerJoin('s.participants', 'p')
          .select('docs.id', 'id')
          .where('s.type = :stageType', { stageType: StageType.RESPONSIBLE })
          .andWhere('p.userId = :userId', { userId: dto.responsibleUserId })
          .getRawMany<{ id: string }>()
      ).map(({ id }) => id);

      if (ids) {
        ids = intersection(ids, idsToAdd);
      } else {
        ids = Array.from(new Set(idsToAdd));
      }
    }

    if (filterByUser) {
      const idsToAdd = (
        await this.repo
          .createQueryBuilder()
          .from(DocumentEntity, 'docs')
          .innerJoin('docs.route', 'r')
          .innerJoin('r.stages', 's')
          .innerJoin('s.participants', 'p')
          .select('docs.id', 'id')
          .andWhere('p.userId = :userId', { userId })
          .andWhere('s.type = :type', { type: StageType.SELECTABLE })
          .getRawMany<{ id: string }>()
      ).map(({ id }) => id);

      if (ids) {
        ids = intersection(ids, idsToAdd);
      } else {
        ids = Array.from(new Set(idsToAdd));
      }
    }

    if (dto.createdAtFrom) {
      query.andWhere('docs.createdAt >= :createdAtFrom', { createdAtFrom: dto.createdAtFrom });
    }

    if (dto.createdAtTo) {
      query.andWhere('docs.createdAt <= :createdAtTo', {
        createdAtTo: dayjs(dto.createdAtTo).endOf('day').toISOString(),
      });
    }

    if (ids) {
      if (ids.length) {
        query.andWhere('docs.id IN (:...ids)', { ids });
      } else {
        query.andWhere('false');
      }
    }

    if (dto.limit !== undefined) {
      query.take(dto.limit);
    }

    if (dto.offset !== undefined) {
      query.skip(dto.offset);
    }

    query.orderBy('docs.date', 'DESC');
    query.addOrderBy('docs.createdAt', 'DESC');
  }

  async getHrRegistry(spaceId: string, userId: string, dto: GetDocumentsRegistryDto) {
    const query = this.createRegistryQuery(spaceId);

    await this.applyRegistryFilters(query, dto, userId);

    const [data, total] = await query.getManyAndCount();

    return { data, total };
  }

  async getEmployeeRegistry(spaceId: string, userId: string, dto: GetDocumentsRegistryDto) {
    const query = this.createRegistryQuery(spaceId);

    await this.applyRegistryFilters(query, dto, userId, true);

    query.andWhere('docs.status <> :draftStatus', { draftStatus: DocumentStatus.DRAFT });

    const [data, total] = await query.getManyAndCount();

    return { data, total };
  }

  async deleteMany(spaceId: string, ids: string[]) {
    const r = await this.repo.softDelete({
      id: In(ids),
      spaceId,
    });
    return r.affected;
  }

  async addComment({ spaceId, id, personId, text }: AddCommentParams) {
    const document = await this.repo.findOneBy({ spaceId, id });
    if (!document) throw new BadRequestException();

    await this.commentsService.addDocumentComment(id, personId, text);

    return this.findById(spaceId, id);
  }

  private async _startFlowById(spaceId: string, id: string, em: EntityManager) {
    const now = new Date();

    const document = await em.findOne(DocumentEntity, {
      where: { id, spaceId },
      relations: {
        route: { stages: { participants: { user: { hiringCandidate: true } } } },
      },
      order: {
        route: { stages: { order: 'ASC' } },
      },
    });
    if (!document) throw new NotFoundException();

    document.status = DocumentStatus.IN_PROCESS;
    document.flowStartedAt = now;
    const firstStage = document.route!.stages?.find((s) => s.order === 1);
    if (firstStage) {
      firstStage.startedAt = now;
      this.routesService.sendStageNotifications(document, firstStage);
    }
    await em.save(document);

    return this.findById(spaceId, id, em);
  }

  async startFlowByIdTx(spaceId: string, id: string) {
    return this.repo.manager.transaction(async (em) => {
      return this._startFlowById(spaceId, id, em);
    });
  }

  async startFlow(spaceId: string, ids: string[]) {
    return this.repo.manager.transaction(async (em) => {
      const now = new Date();

      const documents = await em.find(DocumentEntity, {
        where: { id: In(ids), spaceId },
        relations: {
          route: { stages: { participants: { user: { hiringCandidate: true } } } },
        },
        order: {
          route: { stages: { order: 'ASC' } },
        },
      });

      documents.forEach((doc) => {
        doc.status = DocumentStatus.IN_PROCESS;
        doc.flowStartedAt = now;

        // выставляем в каждый первый этап каждого документа дату старта
        // нужно для того, чтобы определить, что этап стартовал и активен
        const firstStage = doc.route!.stages?.find((s) => s.order === 1);
        if (firstStage) {
          firstStage.startedAt = now;
          this.routesService.sendStageNotifications(doc, firstStage);
        }
      });

      await em.save(documents);
    });
  }

  signSes(spaceId: string, id: string, user: UserEntity) {
    return this.repo.manager.transaction(async (em) => {
      const document = await this.findById(spaceId, id, em);
      if (!document) throw new NotFoundException(`document with id ${id} not found`);

      await this.routesService.handleCurrentStage(
        document,
        user.id,
        StageActionType.SIGNING,
        em,
        ParticipantStageSigningType.SES,
      );
      await this.sesService.signDocument(document, user, em);
      const signatures = await this.getSignatures(document, em);

      const newPrintFileId = await this.pdfService.updateSignaturesPage(document, signatures);
      if (newPrintFileId !== document.printFormFileId) {
        em.update(DocumentEntity, document.id, { printFormFileId: newPrintFileId });
      }

      return this.findById(spaceId, id, em);
    });
  }

  reviewAndSignSes(spaceId: string, id: string, user: UserEntity) {
    return this.repo.manager.transaction(async (em) => {
      const document = await this.findById(spaceId, id, em);
      if (!document) throw new NotFoundException(`Документ не найден`);
      if (!document.flowCompletedAt)
        throw new BadRequestException('Документооборот еще не завершен');
      const userSigntureFound = await em.existsBy(ReviewEntity, {
        userId: user.id,
        documentId: id,
      });
      if (userSigntureFound)
        throw new NotFoundException(`Пользователь уже ознакомился с документом`);

      const signature = await this.sesService.signDocument(document, user, em);
      await this.reviewService.reviewDocument(document, user, signature, em);
      const signatures = await this.getSignatures(document, em);

      const newPrintFileId = await this.pdfService.updateSignaturesPage(document, signatures);
      if (newPrintFileId !== document.printFormFileId) {
        em.update(DocumentEntity, document.id, { printFormFileId: newPrintFileId });
      }

      return this.findById(spaceId, id, em);
    });
  }

  signQes(spaceId: string, id: string, user: UserEntity, dto: SignQesDto) {
    return this.repo.manager.transaction(async (em) => {
      const document = await this.findById(spaceId, id, em);
      if (!document) throw new NotFoundException('Документ не найден');

      await this.routesService.handleCurrentStage(
        document,
        user.id,
        StageActionType.SIGNING,
        em,
        ParticipantStageSigningType.QES,
      );
      await this.qesService.signDocument({ ...dto, document, user }, em);
      const signatures = await this.getSignatures(document, em);

      const newPrintFileId = await this.pdfService.updateSignaturesPage(document, signatures);
      if (newPrintFileId !== document.printFormFileId) {
        em.update(DocumentEntity, document.id, { printFormFileId: newPrintFileId });
      }

      return this.findById(spaceId, id, em);
    });
  }

  async getSignatures(document: DocumentEntity, em: EntityManager) {
    const sesSignatures = await this.sesService.getSignatures(document, em);
    const qesSignatures = await this.qesService.getSignatures(document, em);
    const nqesSignatures = await this.nqesService.getSignatures(document, em);
    const signatures: (SesEntity | QesEntity | NqesSignatureEntity)[] = [
      ...sesSignatures,
      ...qesSignatures,
      ...nqesSignatures,
    ];
    signatures.sort((s1, s2) => s1.signedAt.getTime() - s2.signedAt.getTime());
    return signatures;
  }

  markAsSeen(spaceId: string, id: string, userId: string) {
    return this.repo.manager.transaction(async (em) => {
      const document = await em.findOne(DocumentEntity, {
        where: { id, spaceId },
        relations: {
          route: {
            stages: {
              participants: {
                user: {
                  hiringCandidate: true,
                },
              },
            },
          },
          organization: true,
        },
        order: { route: { stages: { order: 'ASC' } } },
      });
      if (!document) throw new NotFoundException(`document with id ${id} not found`);

      try {
        await this.routesService.handleCurrentStage(
          document,
          userId,
          StageActionType.RECEIVING,
          em,
        );
      } catch (e) {}

      return this.findById(spaceId, id, em);
    });
  }

  process(spaceId: string, id: string, user: UserEntity) {
    return this.repo.manager.transaction(async (em) => {
      const document = await this.findById(spaceId, id, em);
      if (!document) throw new NotFoundException(`document with id ${id} not found`);

      await this.routesService.handleCurrentStage(
        document,
        user.id,
        StageActionType.PROCESSING,
        em,
      );
      await this.sesService.signDocument(document, user, em);

      return this.findById(spaceId, id, em);
    });
  }

  approve(spaceId: string, id: string, user: UserEntity) {
    return this.repo.manager.transaction(async (em) => {
      const document = await this.findById(spaceId, id, em);
      if (!document) throw new NotFoundException(`document with id ${id} not found`);

      await this.routesService.handleCurrentStage(document, user.id, StageActionType.APPROVING, em);
      await this.sesService.signDocument(document, user, em);

      const signatures = await this.getSignatures(document, em);

      const newPrintFileId = await this.pdfService.updateSignaturesPage(document, signatures);
      if (newPrintFileId !== document.printFormFileId) {
        em.update(DocumentEntity, document.id, { printFormFileId: newPrintFileId });
      }

      return this.findById(spaceId, id, em);
    });
  }

  review(spaceId: string, id: string, user: UserEntity) {
    return this.repo.manager.transaction(async (em) => {
      const document = await this.findById(spaceId, id, em);
      if (!document) throw new NotFoundException(`document with id ${id} not found`);

      await this.routesService.handleCurrentStage(document, user.id, StageActionType.REVIEW, em);
      await this.sesService.signDocument(document, user, em);

      return this.findById(spaceId, id, em);
    });
  }

  setResponsible(spaceId: string, id: string, user: UserEntity) {
    return this.repo.manager.transaction(async (em) => {
      const document = await em.findOne(DocumentEntity, {
        where: { id, spaceId },
        relations: {
          route: {
            stages: {
              participants: {
                user: {
                  hiringCandidate: true,
                },
              },
            },
          },
          organization: true,
        },
        order: { route: { stages: { order: 'ASC' } } },
      });
      if (!document) throw new NotFoundException();

      const isUserExists = await em.existsBy(UserEntity, { id: user.id });

      if (!isUserExists) throw new BadRequestException('Пользователь не найден');

      // TODO: здесь нужно будет переназначать ответственного в будущем
      if (document.responsibleId) {
        throw new BadRequestException('Ответственный уже назначен');
      }

      // проставляем ответственного в документ
      document.responsibleId = user.personId;

      // дальше нужно завершить текущий этап, если основное условие выполнено
      await this.routesService.handleSetResponsible(document, user.id, em);

      return this.findById(spaceId, id, em);
    });
  }

  reject(spaceId: string, id: string, userId: string, reason: string) {
    return this.repo.manager.transaction(async (em) => {
      const document = await em.findOne(DocumentEntity, {
        where: { spaceId, id },
        relations: {
          route: {
            stages: {
              participants: {
                user: {
                  hiringCandidate: true,
                },
              },
            },
          },
        },
        order: { route: { stages: { order: 'ASC' } } },
      });
      if (!document) throw new NotFoundException();
      if (document.rejectedAt) throw new BadRequestException('Документ уже был отклонен');

      document.rejectedAt = new Date();
      document.rejectReason = reason;
      document.status = DocumentStatus.REJECTED;

      await this.routesService.handleCurrentStage(document, userId, 'reject', em);

      if (document.externalId) {
        await em.save(
          Sync1cEventEntity,
          new Sync1cEventDocumentRejected(document.spaceId, document.externalId, reason),
        );
      }

      return this.findById(spaceId, id, em);
    });
  }

  async generateApproversPdf(spaceId: string, id: string) {
    const document = await this.findById(spaceId, id);

    const stages =
      document?.route?.stages?.filter((s) => s.actionType === StageActionType.APPROVING) ?? [];

    const allParticipants = stages
      .map((s) => s.participants)
      .flat()
      .sort((a, b) => {
        if (!a.approvedAt) return 1;
        if (!b.approvedAt) return -1;
        return dayjs(b.approvedAt).isAfter(a.approvedAt) ? -1 : 1;
      })
      .map((p) => ({
        fullName: getFullName(p.user!.person!),
        positions: p
          .user!.person!.employees.map((e) => e.position)
          .flat()
          .filter((pos, idx, arr) => !!pos && arr.indexOf(pos) === idx)
          .map((pos) => pos!.name)
          .join(', '),
        doneAt: p.approvedAt ? formatDatetime(p.approvedAt) : null,
      }));

    const approved = allParticipants.filter((p) => !!p.doneAt);

    const docName = this.getDocumentName(document);
    const docDate = formatDate(document.date);

    const pdf = await this.pdfService.generatePdf('approvers_list.hbs', {
      type: 'документа',
      name: docName,
      date: docDate,
      generateDate: formatDatetime(new Date()),
      doneCount: approved.length,
      allCount: allParticipants.length,
      people: allParticipants,
    });

    const filename = `Лист_согласования_документа_"${docName}"_от_${docDate}.pdf`;

    return { body: pdf, filename };
  }

  async generateReviewersPdf(spaceId: string, id: string) {
    const document = await this.findById(spaceId, id);

    const stages =
      document?.route?.stages?.filter((s) => s.actionType === StageActionType.REVIEW) ?? [];

    let allParticipants = stages
      .map((s) => s.participants)
      .flat()
      .sort((a, b) => {
        if (!a.reviewedAt) return 1;
        if (!b.reviewedAt) return -1;
        return dayjs(b.reviewedAt).isAfter(a.reviewedAt) ? -1 : 1;
      })
      .map((p) => ({
        fullName: getFullName(p.user!.person!),
        positions: p
          .user!.person!.employees.map((e) => e.position)
          .flat()
          .filter((pos, idx, arr) => !!pos && arr.indexOf(pos) === idx)
          .map((pos) => pos!.name)
          .join(', '),
        doneAt: p.reviewedAt ? formatDatetime(p.reviewedAt) : null,
      }));

    if (document.flowCompletedAt)
      allParticipants = allParticipants.concat(await this.reviewService.generateSignaturesData(id));

    const approved = allParticipants.filter((p) => !!p.doneAt);

    const docName = this.getDocumentName(document);
    const docDate = formatDate(document.date);

    const pdf = await this.pdfService.generatePdf('reviewers_list.hbs', {
      type: 'документа',
      name: docName,
      date: docDate,
      generateDate: formatDatetime(new Date()),
      doneCount: approved.length,
      allCount: allParticipants.length,
      people: allParticipants,
    });
    const filename = `Лист_ознакомления_документа_"${docName}"_от_${docDate}.pdf`;

    return { body: pdf, filename };
  }

  private async getArchiveFiles(document: DocumentEntity): Promise<AsyncZippable> {
    const originalFile = await this.filesService.getFileById(document.originalFileId);
    const printFormFile = await this.filesService.getFileById(document.printFormFileId);
    const protocolFile = await this.pdfService.generateProtocolPdf(document, true);
    const printFormName = 'Печатная_форма.pdf';

    const qesSignatures = await this.qesService.findByDocumentId(document.id);
    const nqesSignatures = await this.nqesService.findByDocumentId(document.id);

    const qesSignaturesFiles = await Promise.all([
      ...qesSignatures.map((s) => this.filesService.getFileById(s.signatureFileId)),
      ...qesSignatures
        .map((s) => (!!s.poa?.xmlFileId ? this.filesService.getFileById(s.poa.xmlFileId) : null))
        .filter(Boolean),
      ...nqesSignatures.map((s) => this.filesService.getFileById(s.signatureFileId)),
    ]);

    const files: AsyncZippable = {
      [originalFile.filename]: await originalFile.body.transformToByteArray(),
      [printFormName]: await printFormFile.body.transformToByteArray(),
    };

    if (protocolFile) {
      files[protocolFile.filename] = protocolFile.body;
    }

    for (const file of qesSignaturesFiles) {
      if (file) {
        files[file.filename] = await file.body.transformToByteArray();
      }
    }

    if (document.wredcDataFileId) {
      const xmlFile = await this.filesService.getFileById(document.wredcDataFileId);
      files['wredc_data.xml'] = await xmlFile.body.transformToByteArray();
    }

    return files;
  }

  async getArchiveById(
    spaceId: string,
    id: string,
  ): Promise<{ data: Uint8Array; filename: string }> {
    const document = await this.findById(spaceId, id);
    const files = await this.getArchiveFiles(document);

    const docName = this.getDocumentName(document);
    const docDate = formatDate(document.date, 'YYYY-MM-DD');

    return new Promise((resolve, reject) => {
      zip(files, {}, (err, data) => {
        if (err) return reject(err);
        resolve({ data, filename: `${docName}_от_${docDate}.zip` });
      });
    });
  }

  async getArchiveByIds(
    spaceId: string,
    ids: string[],
  ): Promise<{ data: Uint8Array; filename: string }> {
    if (ids.length === 0) throw new BadRequestException('Список не должен быть пустым');

    const documents = await this.findManyByIds(spaceId, ids);
    const result: AsyncZippable = {};

    const promises = [];

    for (const d of documents) {
      const docName = this.getDocumentName(d);
      const docDate = formatDate(d.date, 'YYYY-MM-DD');
      const folderName = `${docName}_от_${docDate}_${d.id}`.replaceAll(' ', '_');

      promises.push(
        new Promise(async (res) => {
          const docFiles = await this.getArchiveFiles(d);
          result[folderName] = docFiles;
          res(null);
        }),
      );
    }

    await Promise.all(promises);

    return new Promise((resolve, reject) => {
      const filename = `Архив документооборота от ${formatDatetime(new Date())}.zip`.replaceAll(
        ' ',
        '_',
      );

      zip(result, {}, (err, data) => {
        if (err) return reject(err);
        resolve({ data, filename });
      });
    });
  }
}

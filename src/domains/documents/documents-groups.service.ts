import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectEntityManager, InjectRepository } from '@nestjs/typeorm';
import dayjs from 'dayjs';
import { EntityManager, In, Repository } from 'typeorm';

import { FileEntity } from '../../files/entities/file.entity';
import { PdfService } from '../../pdf/pdf.service';
import { DocumentTypeEntity } from '../documents-types/entities/document-type.entity';
import { OrganizationEntity } from '../organizations/entities/organization.entity';
import { ParticipantEntity } from '../routes/entities/participant.entity';
import { RouteEntity } from '../routes/entities/route.entity';
import { StageEntity } from '../routes/entities/stage.entity';
import { RoutesService } from '../routes/routes.service';

import { AddDocumentInGroupDto } from './dto/add-document-in-group.dto';
import { CreateDocumentsGroupDto } from './dto/create-documents-group.dto';
import { GetDocumentsGroupsRegistryDto } from './dto/get-documents-groups-registry.dto';
import { DocumentEntity, DocumentStatus } from './entities/document.entity';
import { DocumentsGroupEntity } from './entities/documents-group.entity';
import { getFindOneDocumentsGroupOptions } from './documents.utils';

@Injectable()
export class DocumentsGroupsService {
  constructor(
    @InjectEntityManager() private readonly entityManager: EntityManager,
    @InjectRepository(DocumentsGroupEntity) private readonly repo: Repository<DocumentsGroupEntity>,
    private readonly pdfService: PdfService,
    private readonly routesService: RoutesService,
  ) {}

  async create(spaceId: string, personId: string, dto: CreateDocumentsGroupDto) {
    return this.entityManager.transaction(async (em) => {
      const organization = await em.findOneBy(OrganizationEntity, {
        id: dto.organizationId,
        spaceId,
      });
      if (!organization) {
        throw new BadRequestException('Организация не найдена');
      }

      const filesIds = dto.documents.map((d) => d.fileId);

      const files = await em.findBy(FileEntity, { id: In(filesIds) });
      if (files.length !== filesIds.length) {
        throw new BadRequestException('Один или несколько файлов не найдены');
      }

      const convertedFiles = new Map<string, FileEntity>();

      try {
        for (const fileId of filesIds) {
          const converted = await this.pdfService.convertToPdfAByFileId(fileId, em);
          convertedFiles.set(fileId, converted);
        }
      } catch (e) {
        if (e instanceof Error) {
          throw new InternalServerErrorException(e);
        } else {
          throw new InternalServerErrorException('Ошибка при конвертации файлов в формат PDF/A-1a');
        }
      }

      const newDocumentsGroup = em.create(DocumentsGroupEntity, {
        date: dto.date,
        organizationId: dto.organizationId,
        name: dto.name,
        hiringProcessId: dto.hiringProcessId,
        spaceId,
      });

      const savedGroup = await em.save(newDocumentsGroup);

      const docsToSave: DocumentEntity[] = [];

      for (const doc of dto.documents) {
        const document = em.create(DocumentEntity, {
          number: doc.number,
          status: DocumentStatus.DRAFT,
          notice: null,
          date: dto.date,
          documentTypeId: doc.documentTypeId,
          organizationId: dto.organizationId,
          creatorId: personId,
          originalFileId: convertedFiles.get(doc.fileId)!.id,
          printFormFileId: convertedFiles.get(doc.fileId)!.id,
          spaceId,
          groupId: savedGroup.id,
        });
        if (dto.hiringProcessId) {
          document.hiringProcessId = dto.hiringProcessId;
        }

        document.route = await this.routesService.createRouteFromTemplate({
          document,
          routeTemplateId: dto.routeTemplateId,
          stages: dto.stages,
          em,
        });

        docsToSave.push(document);
      }

      await em.save(docsToSave);
    });
  }

  async getGroupsHrRegistry(
    spaceId: string,
    dto: GetDocumentsGroupsRegistryDto,
  ): Promise<{ data: DocumentsGroupEntity[]; total: number }> {
    const query = this.repo
      .createQueryBuilder('group')
      .leftJoin('group.organization', 'org')
      .where('group.space_id = :spaceId', { spaceId })
      .select([
        'group.id',
        'group.name',
        'group.date',
        'group.createdAt',
        'org.id',
        'org.shortName',
      ]);

    if (dto.name) {
      query.andWhere('group.name ILIKE :name', { name: `%${dto.name}%` });
    }

    if (dto.organizationId) {
      query.andWhere('group.organizationId = :organizationId', {
        organizationId: dto.organizationId,
      });
    }

    if (dto.dateFrom) {
      query.andWhere('group.date >= :dateFrom', { dateFrom: dto.dateFrom });
    }

    if (dto.dateTo) {
      query.andWhere('group.date <= :dateTo', { dateTo: dto.dateTo });
    }

    if (dto.createdAtFrom) {
      query.andWhere('group.createdAt >= :createdAtFrom', { createdAtFrom: dto.createdAtFrom });
    }

    if (dto.createdAtTo) {
      query.andWhere('group.createdAt <= :createdAtTo', {
        createdAtTo: dayjs(dto.createdAtTo).endOf('day').toISOString(),
      });
    }

    if (dto.limit !== undefined) {
      query.take(dto.limit);
    }

    if (dto.offset !== undefined) {
      query.skip(dto.offset);
    }

    query.orderBy('group.date', 'DESC');
    query.addOrderBy('group.createdAt', 'DESC');

    const [data, total] = await query.getManyAndCount();

    return { data, total };
  }

  async findById(
    spaceId: string,
    id: string,
    em?: EntityManager,
  ): Promise<DocumentsGroupEntity | null> {
    const options = getFindOneDocumentsGroupOptions(spaceId, id);
    return await (em ?? this.entityManager).findOne(DocumentsGroupEntity, options);
  }

  async startFlowById(spaceId: string, groupId: string): Promise<DocumentsGroupEntity> {
    return await this.entityManager.transaction(async (em) => {
      const found = await em.findOne(DocumentsGroupEntity, {
        where: { spaceId, id: groupId },
        relations: {
          documents: { route: { stages: { participants: { user: { hiringCandidate: true } } } } },
        },
      });
      if (!found) throw new NotFoundException('Группа документов не найдена');

      const draftDocs = found.documents!.filter((d) => d.status === DocumentStatus.DRAFT);
      const now = new Date();

      for (const doc of draftDocs) {
        doc.status = DocumentStatus.IN_PROCESS;
        doc.flowStartedAt = now;
        const firstStage = doc.route!.stages?.find((s) => s.order === 1);
        if (firstStage) {
          firstStage.startedAt = now;
          this.routesService.sendStageNotifications(doc, firstStage);
        }
      }

      await em.save(draftDocs);

      const result = await this.findById(spaceId, groupId, em);
      return result!;
    });
  }

  async addDocumentInGroup(
    spaceId: string,
    id: string,
    personId: string,
    dto: AddDocumentInGroupDto,
  ) {
    return await this.entityManager.transaction(async (em) => {
      const group = await em.findOne(DocumentsGroupEntity, {
        where: { spaceId, id },
        relations: { documents: { route: { stages: { participants: true } } } },
      });
      if (!group) throw new NotFoundException('Группа документов не найдена');

      const isDocumentTypeExists = await em.existsBy(DocumentTypeEntity, {
        id: dto.documentTypeId,
      });
      if (!isDocumentTypeExists) throw new BadRequestException('Тип документа не найден');

      const isFileExists = await em.existsBy(FileEntity, { id: dto.fileId });
      if (!isFileExists) throw new BadRequestException('Файл не найден');

      const convertedFile = await this.pdfService.convertToPdfAByFileId(dto.fileId, em);

      const newDocument = em.create(DocumentEntity, {
        number: dto.number,
        status: DocumentStatus.DRAFT,
        notice: null,
        date: dto.date,
        documentTypeId: dto.documentTypeId,
        organizationId: group.organizationId,
        creatorId: personId,
        originalFileId: convertedFile.id,
        printFormFileId: convertedFile.id,
        spaceId,
        groupId: group.id,
      });

      const existingRoute = group.documents![0].route!;

      const newStages = existingRoute.stages!.map((s) =>
        em.create(StageEntity, {
          order: s.order,
          completeCondition: s.completeCondition,
          responsibleEnabled: s.responsibleEnabled,
          canDeleteBeforeStageCompleted: s.canDeleteBeforeStageCompleted,
          type: s.type,
          actionType: s.actionType,
          signingType: s.signingType,
          placeholder: s.placeholder,
          multipleSigners: s.multipleSigners,
          participants: s.participants.map((p) =>
            em.create(ParticipantEntity, { userId: p.userId }),
          ),
        }),
      );

      newDocument.route = em.create(RouteEntity, {
        templateId: existingRoute.templateId,
        stages: newStages,
      });

      await em.save(newDocument);

      return await this.findById(spaceId, id, em);
    });
  }
}

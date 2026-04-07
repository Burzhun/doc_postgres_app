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
import { PdfService } from '../../pdf/pdf.service';
import { formatDate, formatDatetime } from '../../shared/lib/dates';
import { getFullName } from '../../shared/lib/person';
import { intersection } from '../../shared/lib/sets';
import { systemFieldsKeys } from '../../templater/templater.constants';
import { TemplaterService } from '../../templater/templater.service';
import { ApplicationTypeEntity } from '../applications-types/entities/application-type.entity';
import { CommentsService } from '../comments/comments.service';
import { EmployeeEntity } from '../employees/entities/employee.entity';
import { NqesSignatureEntity } from '../nqes/entities/nqes-signature.entity';
import { NqesService } from '../nqes/nqes.service';
import { PersonEntity } from '../people/entities/person.entity';
import { RelationsService } from '../relations/relations.service';
import { ParticipantStageSigningType } from '../routes/entities/participant.entity';
import { RoutesService } from '../routes/routes.service';
import { StageActionType, StageType } from '../routes-templates/entities/stage-template.entity';
import { SignQesDto } from '../signatures/dto/sign-qes.dto';
import { QesEntity } from '../signatures/entities/qes.entity';
import { SesEntity } from '../signatures/entities/ses.entity';
import { QesService } from '../signatures/qes.service';
import { SesService } from '../signatures/ses.service';
import { CompactTemplateFieldDto } from '../template-fields/dto/template-field.dto';
import { TemplateFieldType } from '../template-fields/entities/template-field.entity';
import { UserEntity } from '../users/entities/user.entity';

import { CreateApplicationDto } from './dto/create-application.dto';
import { CreateApplicationFileDto } from './dto/create-application-file.dto';
import { CreateSignedApplicationDto } from './dto/create-signed-application.dto';
import {
  GetApplicationsRegistryDto,
  GetApplicationsRegistryStatus,
} from './dto/get-applications-registry.dto';
import { UpdateApplicationDto } from './dto/update-application.dto';
import { ApplicationEntity } from './entities/application.entity';
import { getFindManyApplicationsOptions, getFindOneApplicationOptions } from './applications.utils';

type AddCommentParams = {
  spaceId: string;
  id: string;
  personId: string;
  text: string;
};

@Injectable()
export class ApplicationsService {
  constructor(
    @InjectRepository(ApplicationEntity) private readonly repo: Repository<ApplicationEntity>,
    @InjectRepository(ApplicationTypeEntity)
    private readonly typesRepo: Repository<ApplicationTypeEntity>,
    @InjectRepository(FileEntity) private readonly filesRepo: Repository<FileEntity>,
    private readonly commentsService: CommentsService,
    private readonly routesService: RoutesService,
    private readonly sesService: SesService,
    private readonly qesService: QesService,
    private readonly pdfService: PdfService,
    private readonly filesService: FilesService,
    private readonly templaterService: TemplaterService,
    private readonly relationsService: RelationsService,
    @Inject(forwardRef(() => NqesService)) private nqesService: NqesService,
  ) {}

  private getApplicationName(a: ApplicationEntity) {
    const name = `${a.applicationType!.name}`;
    return name.replaceAll(' ', '_');
  }

  async findById(spaceId: string, id: string, em?: EntityManager) {
    const options = getFindOneApplicationOptions(spaceId, id);
    const application = em
      ? await em.findOne(ApplicationEntity, options)
      : await this.repo.findOne(options);
    if (!application) throw new NotFoundException();

    const related = await this.relationsService.loadRelatedEntities(id, this.repo.manager);
    application.related = related;
    return application;
  }

  async findManyByIds(spaceId: string, ids: string[], em?: EntityManager) {
    if (ids.length === 0) {
      return [];
    }

    const options = getFindManyApplicationsOptions(spaceId, ids);
    return em ? await em.find(ApplicationEntity, options) : await this.repo.find(options);
  }

  /**
   * Формирует объект с данными формата {key: value} для дальнейшего заполнения
   * файла шаблона этими данными
   *
   * @param params.applicationType Вид документа
   * @param params.employee Сотрудник
   * @param params.organizationTopManager Руководитель организации, в которой работает сотрудник
   * @param params.templateFields Данные пользовательских полей
   * @param params.date Дата заявления
   */
  private _collectTemplateFields(params: {
    applicationType: ApplicationTypeEntity;
    employee: EmployeeEntity;
    organizationTopManager: PersonEntity;
    templateFields: CompactTemplateFieldDto[];
    date: string;
  }): Record<string, string | number | boolean> {
    const { applicationType, employee, organizationTopManager, templateFields, date } = params;

    // заполняем пользовательскими полями объект с данными для подстановки в шаблон
    const templateFieldsObj: Record<string, string | number | boolean> = {};
    templateFields.forEach((tf) => {
      if (tf.value === null) return;
      const foundTf = applicationType.templateFields?.find((atf) => tf.key === atf.key);
      templateFieldsObj[tf.key] =
        foundTf?.type === TemplateFieldType.DATE ? formatDate(tf.value as string) : tf.value;
    });

    // достаем и заполняем системные поля
    if (employee.person) {
      templateFieldsObj[systemFieldsKeys.applicantLastName] = employee.person.lastName;
      templateFieldsObj[systemFieldsKeys.applicantFirstName] = employee.person.firstName;
      templateFieldsObj[systemFieldsKeys.applicantPatronymic] = employee.person.patronymic || '';
    }

    if (employee.position) {
      templateFieldsObj[systemFieldsKeys.applicantPosition] = employee.position.name;
    }

    if (employee.organization) {
      templateFieldsObj[systemFieldsKeys.organizationName] = employee.organization.name;
      templateFieldsObj[systemFieldsKeys.organizationShortName] = employee.organization.shortName;
    }

    if (employee.department) {
      templateFieldsObj[systemFieldsKeys.applicantDepartment] = employee.department.name;
    }

    templateFieldsObj[systemFieldsKeys.managerLastName] = organizationTopManager.lastName;
    templateFieldsObj[systemFieldsKeys.managerFirstName] = organizationTopManager.firstName;
    templateFieldsObj[systemFieldsKeys.managerPatronymic] = organizationTopManager.patronymic || '';

    const organizationTopManagerEmployee = organizationTopManager.employees.find(
      (e) => e.organizationId === employee.organizationId,
    );

    if (organizationTopManagerEmployee?.position) {
      templateFieldsObj[systemFieldsKeys.managerPosition] =
        organizationTopManagerEmployee.position.name;
    }

    if (organizationTopManagerEmployee?.department) {
      templateFieldsObj[systemFieldsKeys.managerDepartment] =
        organizationTopManagerEmployee.department.name;
    }

    templateFieldsObj[systemFieldsKeys.applicationDate] = dayjs(date).format('DD.MM.YYYY');

    return templateFieldsObj;
  }

  /**
   * Заполняет docx файл шаблона переданными данными и трансформирует его в pdf в формате PDF/A-1a
   *
   * @param applicationType Тип заявления
   * @param templateFields Поля для заполнения шаблона
   * @param organizationId UUID организации, по которой создается заявление
   * @param em EntityManager
   */
  private async _prepareFile(
    applicationType: ApplicationTypeEntity,
    templateFields: Record<string, string | number | boolean>,
    organizationId: string,
    em: EntityManager,
  ): Promise<Buffer> {
    if (!applicationType.defaultTemplateFileId) {
      throw new BadRequestException('К виду заявления не прикреплен файл шаблона');
    }

    // получаем файл шаблона заявления
    let templateFile;

    const organizationTemplate = applicationType.organizationsTemplates?.find(
      (ot) => ot.organizationId === organizationId,
    );

    // если есть конкретный шаблон по организации – загружаем его, иначе общий
    if (organizationTemplate) {
      templateFile = await this.filesService.getFileById(organizationTemplate.templateFileId, em);
    } else {
      templateFile = await this.filesService.getFileById(applicationType.defaultTemplateFileId, em);
    }

    // получаем файл шаблона заявления
    const templateFileResponse = await templateFile.body.transformToByteArray();
    const templateFileBuf = Buffer.from(templateFileResponse.buffer);

    // заполняем шаблон сформированными данными
    let applicationFileBuf: Buffer;
    const fillResult = await this.templaterService.fill(templateFileBuf, templateFields);
    if (fillResult.result) {
      applicationFileBuf = fillResult.result;
    } else {
      throw new InternalServerErrorException(
        `Ошибка заполнения шаблона: ${fillResult.errors.join(', ')}`,
      );
    }

    // конвертируем заполненный файл в PDF/A-1a
    let filledPdfFileBuf: Buffer;
    try {
      filledPdfFileBuf = await this.pdfService.convertToPdfAByBuffer(applicationFileBuf);
    } catch (e) {
      const msg = 'Не удалось создать заявление';
      if (e instanceof Error) {
        throw new InternalServerErrorException(`${msg}: ${e.message}`);
      } else {
        throw e;
      }
    }

    return filledPdfFileBuf;
  }

  async create(spaceId: string, { attachmentsIds, ...dto }: CreateApplicationDto) {
    return this.repo.manager.transaction(async (em) => {
      const applicationType = await em.findOne(ApplicationTypeEntity, {
        where: { id: dto.applicationTypeId, spaceId },
        relations: { templateFields: true, organizationsTemplates: true },
      });
      if (!applicationType) throw new BadRequestException('Не найден тип заявления');

      if (!applicationType.allowRetroactively) {
        if (dayjs().format('YYYY-MM-DD') < dto.date) {
          throw new BadRequestException(
            'Для этого типа заявления нельзя выбрать дату, которая уже прошла',
          );
        }
      }

      const employee = await em.findOne(EmployeeEntity, {
        where: { id: dto.employeeId },
        relations: {
          person: true,
          position: true,
          organization: true,
          department: true,
        },
      });
      if (!employee) {
        throw new BadRequestException('Не найден сотрудник');
      }

      if (!employee.organization?.topManagerId) {
        throw new BadRequestException(
          'Не найдено лицо, действующее без доверенности в организации',
        );
      }
      const organizationTopManager = await em.findOne(PersonEntity, {
        where: { id: employee.organization.topManagerId },
        relations: { employees: { position: true, department: true } },
      });
      if (!organizationTopManager) {
        throw new BadRequestException(
          'Не найдено лицо, действующее без доверенности в организации',
        );
      }

      const templateFields = this._collectTemplateFields({
        applicationType,
        employee,
        organizationTopManager,
        templateFields: dto.templateFields,
        date: dto.date,
      });

      const applicationFileBuffer = await this._prepareFile(
        applicationType,
        templateFields,
        employee.organizationId,
        em,
      );

      const applicationFile = await this.filesService.uploadFileAsBuffer(
        applicationFileBuffer,
        applicationType.name.replaceAll(' ', '_'),
        'application/pdf',
        em,
      );

      const attachments = await em.findBy(FileEntity, { id: In(attachmentsIds) });

      const newApplication = em.create(ApplicationEntity, {
        ...dto,
        employeeId: dto.employeeId,
        employee,
        spaceId,
        fileId: applicationFile.id,
        printFormFileId: applicationFile.id,
        attachments,
      });
      newApplication.createdAt = new Date();

      const newRoute = await this.routesService.createRouteFromTemplate({
        application: newApplication,
        routeTemplateId: applicationType.routeTemplateId,
        stages: dto.stages,
        em,
      });

      // запускаем маршрут, проставляя startedAt в первый этап
      const firstStage = newRoute.stages?.find((s) => s.order === 1);
      if (firstStage) {
        firstStage.startedAt = newApplication.createdAt;
      }

      newApplication.route = newRoute;

      const saved = await em.save(newApplication);
      this.routesService.sendStageNotifications(newApplication, newApplication.route!.stages![0]);

      return this.findById(spaceId, saved.id, em);
    });
  }

  async generateApplicationFile(spaceId: string, { ...dto }: CreateApplicationFileDto) {
    return this.repo.manager.transaction(async (em) => {
      const applicationType = await em.findOne(ApplicationTypeEntity, {
        where: { id: dto.applicationTypeId, spaceId },
        relations: { templateFields: true, organizationsTemplates: true },
      });
      if (!applicationType) throw new BadRequestException('Не найден тип заявления');

      if (!applicationType.allowRetroactively) {
        if (dayjs().format('YYYY-MM-DD') < dto.date) {
          throw new BadRequestException(
            'Для этого типа заявления нельзя выбрать дату, которая уже прошла',
          );
        }
      }

      const employee = await em.findOne(EmployeeEntity, {
        where: { id: dto.employeeId },
        relations: {
          person: true,
          position: true,
          organization: true,
          department: true,
        },
      });
      if (!employee) {
        throw new BadRequestException('Не найден сотрудник');
      }

      if (!employee.organization?.topManagerId) {
        throw new BadRequestException(
          'Не найдено лицо, действующее без доверенности в организации',
        );
      }
      const organizationTopManager = await em.findOne(PersonEntity, {
        where: { id: employee.organization.topManagerId },
        relations: { employees: { position: true, department: true } },
      });
      if (!organizationTopManager) {
        throw new BadRequestException(
          'Не найдено лицо, действующее без доверенности в организации',
        );
      }

      const templateFields = this._collectTemplateFields({
        applicationType,
        employee,
        organizationTopManager,
        templateFields: dto.templateFields,
        date: dto.date,
      });

      const applicationFileBuffer = await this._prepareFile(
        applicationType,
        templateFields,
        employee.organizationId,
        em,
      );

      return { fileBuffer: applicationFileBuffer };
    });
  }

  async createSignedApplication(
    spaceId: string,
    { attachmentsIds, ...dto }: CreateSignedApplicationDto,
    userId: string,
  ) {
    return this.repo.manager.transaction(async (em) => {
      const applicationType = await em.findOne(ApplicationTypeEntity, {
        where: { id: dto.applicationTypeId, spaceId },
        relations: { templateFields: true, organizationsTemplates: true },
      });
      if (!applicationType) throw new BadRequestException('Не найден тип заявления');

      if (!applicationType.allowRetroactively) {
        if (dayjs().format('YYYY-MM-DD') < dto.date) {
          throw new BadRequestException(
            'Для этого типа заявления нельзя выбрать дату, которая уже прошла',
          );
        }
      }
      const employee = await em.findOne(EmployeeEntity, {
        where: { id: dto.employeeId },
        relations: {
          person: true,
          position: true,
          organization: true,
          department: true,
        },
      });
      if (!employee) {
        throw new BadRequestException('Не найден сотрудник');
      }

      if (!employee.organization?.topManagerId) {
        throw new BadRequestException(
          'Не найдено лицо, действующее без доверенности в организации',
        );
      }
      const organizationTopManager = await em.findOne(PersonEntity, {
        where: { id: employee.organization.topManagerId },
        relations: { employees: { position: true, department: true } },
      });
      if (!organizationTopManager) {
        throw new BadRequestException(
          'Не найдено лицо, действующее без доверенности в организации',
        );
      }

      const attachments = await em.findBy(FileEntity, { id: In(attachmentsIds) });

      const buffer = Buffer.from(dto.fileBuffer.data);

      const applicationFile = await this.filesService.uploadFileAsBuffer(
        buffer,
        applicationType.name.replaceAll(' ', '_') + '.pdf',
        'application/pdf',
        em,
      );

      const newApplication = em.create(ApplicationEntity, {
        ...dto,
        employeeId: dto.employeeId,
        employee,
        spaceId,
        fileId: applicationFile.id,
        printFormFileId: applicationFile.id,
        attachments,
      });
      newApplication.createdAt = new Date();

      const newRoute = await this.routesService.createRouteFromTemplate(
        {
          application: newApplication,
          routeTemplateId: applicationType.routeTemplateId,
          stages: dto.stages,
          em,
        },
        userId,
      );

      // запускаем маршрут, проставляя startedAt в первый этап
      const firstStage = newRoute.stages?.find((s) => s.order === 1);
      if (firstStage) {
        firstStage.startedAt = newApplication.createdAt;
      }

      newApplication.route = newRoute;

      const saved = await em.save(newApplication);
      this.routesService.sendStageNotifications(newApplication, newApplication.route!.stages![0]);

      await this.nqesService.activateToken(
        spaceId,
        dto.processId,
        {
          code: dto.code,
          documentId: saved.id,
          isApplication: true,
        },
        em,
      );

      return this.findById(spaceId, saved.id, em);
    });
  }

  async update(spaceId: string, id: string, dto: UpdateApplicationDto) {
    const application = await this.repo.findOneBy({ id, spaceId });
    if (!application) throw new NotFoundException();

    if (dto.applicationTypeId) {
      const isExists = await this.typesRepo.existsBy({ id: dto.applicationTypeId });
      if (!isExists) throw new BadRequestException();
    }

    let attachments = undefined;
    if (dto.attachmentsIds) {
      attachments = await this.filesRepo.findBy({ id: In(dto.attachmentsIds) });
    }

    await this.repo.save(this.repo.merge(application, { ...dto, attachments }));

    return this.findById(spaceId, id);
  }

  private createRegistryQuery(spaceId: string) {
    return this.repo
      .createQueryBuilder('a')
      .leftJoin('a.applicationType', 'at')
      .loadRelationCountAndMap('a.commentsCount', 'a.comments')
      .leftJoin('a.employee', 'cr')
      .leftJoin('cr.organization', 'cr_org')
      .leftJoin('cr.department', 'cr_dep')
      .leftJoin('cr.person', 'pers')
      .leftJoin('pers.employees', 'emp')
      .leftJoin('emp.organization', 'org')
      .leftJoin('emp.position', 'pos')
      .leftJoin('emp.department', 'dep')
      .leftJoin('a.file', 'f')
      .leftJoin('a.printFormFile', 'pff')
      .innerJoin('a.route', 'r')
      .leftJoin('r.stages', 'st')
      .leftJoin('st.participants', 'p')
      .leftJoin('p.user', 'pu')
      .leftJoin('pu.person', 'pup')
      .select([
        'a.id',
        'a.date',
        'a.createdAt',
        'a.rejectedAt',
        'a.flowCompletedAt',
        'a.deletedAt',
        'at.id',
        'at.name',
        'cr.id',
        'pers.id',
        'pers.firstName',
        'pers.lastName',
        'pers.patronymic',
        'emp.id',
        'pos.id',
        'pos.name',
        'cr_org.id',
        'cr_org.shortName',
        'cr_dep.id',
        'cr_dep.name',
        'org.id',
        'org.shortName',
        'dep.id',
        'dep.name',
        'f.id',
        'f.name',
        'pff.id',
        'pff.name',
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
      ])
      .where('a.spaceId = :spaceId', { spaceId });
  }

  private async applyRegistryFilters(
    query: SelectQueryBuilder<ApplicationEntity>,
    dto: GetApplicationsRegistryDto,
    userId: string,
    filterByUser?: boolean,
  ) {
    let ids: string[] | null = null;

    if (dto.status === GetApplicationsRegistryStatus.SIGNED) {
      query.andWhere('a.flowCompletedAt IS NOT NULL');
    } else if (dto.status === GetApplicationsRegistryStatus.REJECTED) {
      query.andWhere('a.rejectedAt IS NOT NULL');
    } else if (dto.status === GetApplicationsRegistryStatus.DELETED) {
      query.withDeleted().andWhere('a.deletedAt IS NOT NULL');
    } else if (dto.status === GetApplicationsRegistryStatus.AWAITING_OTHERS_SIGNING) {
      query.andWhere('a.flowCompletedAt IS NULL').andWhere('a.rejectedAt IS NULL');
    } else if (dto.status === GetApplicationsRegistryStatus.AWAITING_MY_SIGNING) {
      query
        .andWhere('a.rejectedAt IS NULL')
        .andWhere('a.flowCompletedAt IS NULL')
        .andWhere('st.startedAt IS NOT NULL')
        .andWhere('st.completedAt IS NULL')
        .andWhere('p.userId = :userId', { userId });
    }

    if (dto.applicationTypeId) {
      query.andWhere('a.applicationTypeId = :typeId', { typeId: dto.applicationTypeId });
    }

    if (dto.dateFrom) {
      query.andWhere('a.date >= :dateFrom', { dateFrom: dto.dateFrom });
    }

    if (dto.dateTo) {
      query.andWhere('a.date <= :dateTo', { dateTo: dto.dateTo });
    }

    if (dto.employeePersonId) {
      query.andWhere('emp.personId = :employeePersonId', {
        employeePersonId: dto.employeePersonId,
      });
    }

    if (dto.organizationId) {
      query.andWhere('cr_org.id = :organizationId', {
        organizationId: dto.organizationId,
      });
    }

    if (dto.departmentId) {
      query.andWhere('cr_dep.id = :departmentId', { departmentId: dto.departmentId });
    }

    if (dto.hrUserId) {
      const idsToAdd = (
        await this.repo
          .createQueryBuilder('a')
          .innerJoin('a.route', 'r')
          .innerJoin('r.stages', 's')
          .innerJoin('s.participants', 'p')
          .select('a.id', 'id')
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
          .createQueryBuilder('a')
          .innerJoin('a.route', 'r')
          .innerJoin('r.stages', 's')
          .innerJoin('s.participants', 'p')
          .select('a.id', 'id')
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

    if (dto.responsibleUserId) {
      const idsToAdd = (
        await this.repo
          .createQueryBuilder()
          .from(ApplicationEntity, 'a')
          .innerJoin('a.route', 'r')
          .innerJoin('r.stages', 's')
          .innerJoin('s.participants', 'p')
          .select('a.id', 'id')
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
      const userEmployeeIds = (
        await this.repo
          .createQueryBuilder()
          .from(UserEntity, 'user')
          .innerJoin('user.person', 'p')
          .innerJoin('p.employees', 'emp')
          .select('emp.id', 'id')
          .where('user.id = :userId', { userId })
          .getRawMany<{ id: string }>()
      ).map(({ id }) => id);

      if (userEmployeeIds.length) {
        query.andWhere('a.employeeId IN (:...userEmployeeIds)', {
          userEmployeeIds: Array.from(new Set(userEmployeeIds)),
        });
      } else {
        query.andWhere('false');
      }
    }

    if (dto.createdAtFrom) {
      query.andWhere('a.createdAt >= :createdAtFrom', { createdAtFrom: dto.createdAtFrom });
    }

    if (dto.createdAtTo) {
      query.andWhere('a.createdAt <= :createdAtTo', {
        createdAtTo: dayjs(dto.createdAtTo).endOf('day').toISOString(),
      });
    }

    if (ids) {
      if (ids.length) {
        query.andWhere('a.id IN (:...ids)', { ids });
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

    query.orderBy('a.date', 'DESC');
    query.addOrderBy('a.createdAt', 'DESC');
  }

  async getHrRegistry(spaceId: string, userId: string, dto: GetApplicationsRegistryDto) {
    const query = this.createRegistryQuery(spaceId);

    await this.applyRegistryFilters(query, dto, userId);

    const [data, total] = await query.getManyAndCount();

    return { data, total };
  }

  async getEmployeeRegistry(spaceId: string, userId: string, dto: GetApplicationsRegistryDto) {
    const query = this.createRegistryQuery(spaceId);

    await this.applyRegistryFilters(query, dto, userId, true);

    const [data, total] = await query.getManyAndCount();

    return { data, total };
  }

  async deleteMany(ids: string[]) {
    const r = await this.repo.softDelete(ids);
    return r.affected;
  }

  async addComment({ spaceId, id, personId, text }: AddCommentParams) {
    const application = await this.repo.findOneBy({ spaceId, id });
    if (!application) throw new BadRequestException();

    await this.commentsService.addApplicationComment(id, personId, text);

    return this.findById(spaceId, id);
  }

  async updateNotice(spaceId: string, id: string, notice: string | null) {
    const application = await this.repo.findOneBy({ id, spaceId });
    if (!application) throw new NotFoundException();

    const saved = await this.repo.save(this.repo.merge(application, { notice }));

    return this.findById(spaceId, saved.id);
  }

  signSes(spaceId: string, id: string, user: UserEntity) {
    return this.repo.manager.transaction(async (em) => {
      const application = await this.findById(spaceId, id, em);
      if (!application) throw new NotFoundException(`application with id ${id} not found`);

      await this.routesService.handleCurrentStage(
        application,
        user.id,
        StageActionType.SIGNING,
        em,
        ParticipantStageSigningType.SES,
      );
      await this.sesService.signApplication(application, user, em);
      const signatures = await this.getSignatures(application, em);

      const newPrintFileId = await this.pdfService.updateSignaturesPage(application, signatures);
      if (newPrintFileId !== application.printFormFileId) {
        em.update(ApplicationEntity, application.id, { printFormFileId: newPrintFileId });
      }

      return this.findById(spaceId, id, em);
    });
  }

  signQes(spaceId: string, id: string, user: UserEntity, dto: SignQesDto) {
    return this.repo.manager.transaction(async (em) => {
      const application = await this.findById(spaceId, id, em);
      if (!application) throw new NotFoundException(`application with id ${id} not found`);

      await this.routesService.handleCurrentStage(
        application,
        user.id,
        StageActionType.SIGNING,
        em,
        ParticipantStageSigningType.QES,
      );
      await this.qesService.signApplication({ ...dto, application, user }, em);
      const signatures = await this.getSignatures(application, em);

      const newPrintFileId = await this.pdfService.updateSignaturesPage(application, signatures);
      if (newPrintFileId !== application.printFormFileId) {
        em.update(ApplicationEntity, application.id, { printFormFileId: newPrintFileId });
      }

      return this.findById(spaceId, id, em);
    });
  }

  markAsSeen(spaceId: string, id: string, userId: string) {
    return this.repo.manager.transaction(async (em) => {
      const application = await em.findOne(ApplicationEntity, {
        where: { id, spaceId },
        relations: {
          route: {
            stages: {
              participants: true,
            },
          },
          applicationType: {
            mintrudDocumentType: true,
          },
        },
        order: { route: { stages: { order: 'ASC' } } },
      });
      if (!application) throw new NotFoundException(`application with id ${id} not found`);

      try {
        await this.routesService.handleCurrentStage(
          application,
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
      const application = await this.findById(spaceId, id, em);
      if (!application) throw new NotFoundException(`application with id ${id} not found`);

      await this.routesService.handleCurrentStage(
        application,
        user.id,
        StageActionType.PROCESSING,
        em,
      );
      await this.sesService.signApplication(application, user, em);

      return this.findById(spaceId, id, em);
    });
  }

  approve(spaceId: string, id: string, user: UserEntity) {
    return this.repo.manager.transaction(async (em) => {
      const application = await this.findById(spaceId, id, em);
      if (!application) throw new NotFoundException(`application with id ${id} not found`);

      await this.routesService.handleCurrentStage(
        application,
        user.id,
        StageActionType.APPROVING,
        em,
      );
      await this.sesService.signApplication(application, user, em);
      const signatures = await this.getSignatures(application, em);

      const newPrintFileId = await this.pdfService.updateSignaturesPage(application, signatures);
      if (newPrintFileId !== application.printFormFileId) {
        em.update(ApplicationEntity, application.id, { printFormFileId: newPrintFileId });
      }

      return this.findById(spaceId, id, em);
    });
  }

  review(spaceId: string, id: string, user: UserEntity) {
    return this.repo.manager.transaction(async (em) => {
      const application = await this.findById(spaceId, id, em);
      if (!application) throw new NotFoundException(`application with id ${id} not found`);

      await this.routesService.handleCurrentStage(application, user.id, StageActionType.REVIEW, em);
      await this.sesService.signApplication(application, user, em);

      return this.findById(spaceId, id, em);
    });
  }

  setResponsible(spaceId: string, id: string, user: UserEntity) {
    return this.repo.manager.transaction(async (em) => {
      const application = await em.findOne(ApplicationEntity, {
        where: { id, spaceId },
        relations: {
          route: {
            stages: {
              participants: true,
            },
          },
        },
        order: { route: { stages: { order: 'ASC' } } },
      });
      if (!application) throw new NotFoundException();

      const isUserExists = await em.existsBy(UserEntity, { id: user.id });

      if (!isUserExists) throw new BadRequestException('user not exists');

      // TODO: здесь нужно будет переназначать ответственного
      if (application.responsibleId) {
        throw new BadRequestException('responsible already exists');
      }

      // проставляем ответственного в документ
      application.responsibleId = user.personId;

      // дальше нужно завершить текущий этап, если основное условие выполнено
      await this.routesService.handleSetResponsible(application, user.id, em);

      return this.findById(spaceId, id, em);
    });
  }

  reject(spaceId: string, id: string, userId: string, reason: string) {
    return this.repo.manager.transaction(async (em) => {
      const application = await em.findOne(ApplicationEntity, {
        where: { spaceId, id },
        relations: {
          route: {
            stages: {
              participants: true,
            },
          },
          applicationType: {
            mintrudDocumentType: true,
          },
        },
        order: { route: { stages: { order: 'ASC' } } },
      });
      if (!application) throw new NotFoundException();
      if (application.rejectedAt) throw new BadRequestException('application already rejected');

      application.rejectedAt = new Date();
      application.rejectReason = reason;

      await this.routesService.handleCurrentStage(application, userId, 'reject', em);

      return this.findById(spaceId, id, em);
    });
  }

  async generateApproversPdf(spaceId: string, id: string) {
    const application = await this.findById(spaceId, id);

    const stages =
      application?.route?.stages?.filter((s) => s.actionType === StageActionType.APPROVING) ?? [];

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

    const docDate = formatDate(application.date);

    const pdf = await this.pdfService.generatePdf('approvers_list.hbs', {
      type: 'заявления',
      name: application.applicationType!.name,
      date: docDate,
      generateDate: formatDatetime(new Date()),
      doneCount: approved.length,
      allCount: allParticipants.length,
      people: allParticipants,
    });

    const filename = `Лист_согласования_заявления_"${application.applicationType!.name.replace(' ', '_')}"_от_${docDate}.pdf`;

    return { body: pdf, filename };
  }

  async generateReviewersPdf(spaceId: string, id: string) {
    const application = await this.findById(spaceId, id);

    const stages =
      application?.route?.stages?.filter((s) => s.actionType === StageActionType.REVIEW) ?? [];

    const allParticipants = stages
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

    const approved = allParticipants.filter((p) => !!p.doneAt);

    const docDate = formatDate(application.date);

    const pdf = await this.pdfService.generatePdf('reviewers_list.hbs', {
      type: 'заявления',
      name: application.applicationType!.name,
      date: docDate,
      generateDate: formatDatetime(new Date()),
      doneCount: approved.length,
      allCount: allParticipants.length,
      people: allParticipants,
    });

    const filename = `Лист_ознакомления_заявления_"${application.applicationType!.name.replace(' ', '_')}"_от_${docDate}.pdf`;

    return { body: pdf, filename };
  }

  private async getArchiveFiles(application: ApplicationEntity) {
    const originalFile = await this.filesService.getFileById(application.file!.id);
    const printFormFile = await this.filesService.getFileById(application.printFormFileId);
    const protocolFile = await this.pdfService.generateProtocolPdf(application);

    const printFormName = 'Печатная_форма.pdf';

    const qesSignatures = await this.qesService.findByApplicationId(application.id);
    const nqesSignatures = await this.nqesService.findByApplicationId(application.id);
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

    if (application.wredcDataFileId) {
      const xmlFile = await this.filesService.getFileById(application.wredcDataFileId);
      files['wredc_data.xml'] = await xmlFile.body.transformToByteArray();
    }

    return files;
  }

  async getSignatures(application: ApplicationEntity, em: EntityManager) {
    const sesSignatures = await this.sesService.getSignatures(application, em);
    const qesSignatures = await this.qesService.getSignatures(application, em);
    const nqesSignatures = await this.nqesService.getSignatures(application, em);
    const signatures: (SesEntity | QesEntity | NqesSignatureEntity)[] = [
      ...sesSignatures,
      ...qesSignatures,
      ...nqesSignatures,
    ];
    signatures.sort((s1, s2) => s1.signedAt.getTime() - s2.signedAt.getTime());
    return signatures;
  }

  async getArchiveById(
    spaceId: string,
    id: string,
  ): Promise<{ data: Uint8Array; filename: string }> {
    const application = await this.findById(spaceId, id);
    const files = await this.getArchiveFiles(application);

    const docName = this.getApplicationName(application);
    const docDate = formatDate(application.date, 'YYYY-MM-DD');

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
    if (ids.length === 0) throw new BadRequestException();

    const applications = await this.findManyByIds(spaceId, ids);
    const result: AsyncZippable = {};

    const promises = [];

    for (const d of applications) {
      const docName = this.getApplicationName(d);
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

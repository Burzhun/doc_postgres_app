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
import { Brackets, EntityManager, Repository, SelectQueryBuilder } from 'typeorm';

import { FilesService } from '../../files/files.service';
import { PdfService } from '../../pdf/pdf.service';
import { formatDate } from '../../shared/lib/dates';
import { systemFieldsKeys } from '../../templater/templater.constants';
import { TemplaterService } from '../../templater/templater.service';
import { EmployeeEntity } from '../employees/entities/employee.entity';
import { NqesSignatureEntity } from '../nqes/entities/nqes-signature.entity';
import { NqesService } from '../nqes/nqes.service';
import { PersonEntity } from '../people/entities/person.entity';
import { RelationsService } from '../relations/relations.service';
import { SignQesDto } from '../signatures/dto/sign-qes.dto';
import { QesEntity } from '../signatures/entities/qes.entity';
import { QesService } from '../signatures/qes.service';
import { StatementResponsibleEntity } from '../statements-responsibles/entities/statement-responsible.entity';
import { StatementTypeEntity } from '../statements-types/entities/statement-type.entity';
import { CompactTemplateFieldDto } from '../template-fields/dto/template-field.dto';
import { TemplateFieldType } from '../template-fields/entities/template-field.entity';
import { UserEntity } from '../users/entities/user.entity';

import { CreateSignedStatementDto } from './dto/create-signed-statement.dto';
import { CreateStatementAnswerDto } from './dto/create-statement-answer.dto';
import { CreateStatementFileDto } from './dto/create-statement-file.dto';
import { GetPersonStatementsDto } from './dto/get-person-statements.dto';
import { RejectStatementsDto } from './dto/reject-statement.dto';
import {
  EStatementStatus,
  StatementAnswerType,
  StatementEntity,
} from './entities/statement.entity';
import { StatementAnswerEntity } from './entities/statement-answer.entity';
import { StatementRequestEntity } from './entities/statement-request.entity';
import { StatementErrors } from './statements.constants';
import { getFindOneStatementOptions } from './statements.utils';

@Injectable()
export class StatementsService {
  constructor(
    @InjectRepository(StatementEntity) private readonly repo: Repository<StatementEntity>,
    private readonly pdfService: PdfService,
    private readonly filesService: FilesService,
    private readonly templaterService: TemplaterService,
    private readonly qesService: QesService,
    private readonly relationsService: RelationsService,
    @Inject(forwardRef(() => NqesService)) private nqesService: NqesService,
  ) {}

  private _collectTemplateFields(params: {
    statementType: StatementTypeEntity;
    employee: EmployeeEntity;
    organizationTopManager: PersonEntity;
    templateFields: CompactTemplateFieldDto[];
    date: string;
  }): Record<string, string | number | boolean> {
    const {
      statementType: applicationType,
      employee,
      organizationTopManager,
      templateFields,
      date,
    } = params;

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
   * @param statementType Тип справки
   * @param templateFields Поля для заполнения шаблона
   * @param em EntityManager
   */
  private async _prepareFile(
    statementType: StatementTypeEntity,
    templateFields: Record<string, string | number | boolean>,
    em: EntityManager,
  ): Promise<Buffer> {
    if (!statementType.requestTemplateFileId) {
      throw new BadRequestException('К виду заявления не прикреплен файл шаблона');
    }

    // получаем файл шаблона заявления
    const templateFile = await this.filesService.getFileById(
      statementType.requestTemplateFileId,
      em,
    );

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

  async generateStatementFile(spaceId: string, dto: CreateStatementFileDto) {
    return this.repo.manager.transaction(async (em) => {
      const statementType = await em.findOne(StatementTypeEntity, {
        where: { id: dto.statementTypeId, spaceId },
        relations: { templateFields: true },
      });
      if (!statementType) throw new BadRequestException('Не найден тип справки');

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
        statementType,
        employee,
        organizationTopManager,
        templateFields: dto.templateFields,
        date: new Date().toISOString(),
      });

      const statementFileBuffer = await this._prepareFile(statementType, templateFields, em);

      return { fileBuffer: statementFileBuffer };
    });
  }

  async createSignedStatement(spaceId: string, dto: CreateSignedStatementDto) {
    return this.repo.manager.transaction(async (em) => {
      const statementType = await em.findOne(StatementTypeEntity, {
        where: { id: dto.statementTypeId, spaceId },
        relations: { templateFields: true },
      });
      if (!statementType) throw new BadRequestException('Не найден тип справки');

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

      const buffer = Buffer.from(dto.fileBuffer.data);

      const statementFile = await this.filesService.uploadFileAsBuffer(
        buffer,
        statementType.name.replaceAll(' ', '_'),
        'application/pdf',
        em,
      );

      const newStatementRequest = em.create(StatementRequestEntity, {
        fileId: statementFile.id,
        printFormFileId: statementFile.id,
      });
      const savedRequest = await em.save(StatementRequestEntity, newStatementRequest);

      const newStatement = em.create(StatementEntity, {
        ...dto,
        employeeId: dto.employeeId,
        typeId: statementType.id,
        employee,
        organizationId: employee.organizationId,
        personId: employee.personId,
        spaceId,
        requestId: savedRequest.id,
        answerType: dto.answerType,
        comment: dto.comment ?? '',
      });
      newStatement.requestCreatedAt = new Date();

      const saved = await em.save(newStatement);

      await this.nqesService.activateToken(
        spaceId,
        dto.processId,
        {
          code: dto.code,
          documentId: saved.id,
          isStatement: true,
        },
        em,
      );

      return this.findById(spaceId, saved.id, em);
    });
  }

  async findById(spaceId: string, id: string, em?: EntityManager) {
    const options = getFindOneStatementOptions(spaceId, id);
    const statement = em
      ? await em.findOne(StatementEntity, options)
      : await this.repo.findOne(options);
    if (!statement) throw new NotFoundException();
    const related = await this.relationsService.loadRelatedEntities(id, this.repo.manager);
    statement.related = related;

    return statement;
  }

  private createRegistryQuery(spaceId: string) {
    return this.repo
      .createQueryBuilder('statements')
      .leftJoin('statements.type', 'st')
      .leftJoin('statements.organization', 'org')
      .leftJoin('statements.person', 'pers')
      .leftJoin('statements.signerPerson', 'signerPers')
      .leftJoin('statements.employee', 'emp')
      .leftJoin('statements.request', 'request')
      .leftJoin('statements.answer', 'answer')
      .leftJoin('emp.department', 'dep')
      .leftJoin('emp.position', 'position')
      .where('org.space_id = :spaceId', { spaceId })
      .select([
        'statements.id',
        'statements.number',
        'statements.type',
        'statements.requestCreatedAt',
        'statements.startedWorkAt',
        'statements.sendOnSigningAt',
        'statements.flowCompletedAt',
        'statements.rejectedAt',
        'statements.personId',
        'statements.signerPersonId',
        'pers.id',
        'pers.firstName',
        'pers.lastName',
        'pers.patronymic',
        'signerPers.id',
        'signerPers.firstName',
        'signerPers.lastName',
        'signerPers.patronymic',
        'dep.name',
        'position.name',
        'st.id',
        'st.name',
        'org.id',
        'org.shortName',
        'request.printFormFileId',
        'answer.fileId',
        'answer.printFormFileId',
        'answer.createdAt',
      ])
      .orderBy('statements.requestCreatedAt', 'DESC');
  }

  private async applyRegistryFilters(
    query: SelectQueryBuilder<StatementEntity>,
    dto: GetPersonStatementsDto,
    personId?: string,
  ) {
    if (personId) query.andWhere('statements.personId = :personId', { personId });

    if (dto.statementTypeId) {
      query.andWhere('statements.typeId = :statementTypeId', {
        statementTypeId: dto.statementTypeId,
      });
    }

    if (dto.number) {
      query.andWhere('statements.number ILIKE :number', { number: `%${dto.number}%` });
    }

    if (dto.organizationId) {
      query.andWhere('statements.organizationId = :organizationId', {
        organizationId: dto.organizationId,
      });
    }

    if (dto.dateFrom) {
      query.andWhere('statements.date >= :dateFrom', { dateFrom: dto.dateFrom });
    }

    if (dto.dateTo) {
      query.andWhere('statements.date <= :dateTo', { dateTo: dto.dateTo });
      query.andWhere('statements.requestCreatedAt >= :dateFrom', { dateFrom: dto.dateFrom });
    }

    if (dto.dateTo) {
      query.andWhere('statements.requestCreatedAt <= :dateTo', { dateTo: dto.dateTo });
    }

    if (dto.name) {
      const nameParts = dto.name.split(' ');
      if (nameParts.length === 1) {
        query.andWhere('CONCAT(pers.firstName, pers.lastName, pers.patronymic) ILIKE :name', {
          name: `%${dto.name}%`,
        });
      } else {
        query.andWhere(
          new Brackets((qb) => {
            qb.where('CONCAT(pers.firstName, pers.lastName, pers.patronymic) ILIKE :word1', {
              word1: `%${nameParts[0]}%`,
            });
            for (let i = 1; i < nameParts.length; i++) {
              qb.andWhere(
                `CONCAT(pers.firstName, pers.lastName, pers.patronymic) ILIKE :word${i + 1}`,
                { [`word${i + 1}`]: `%${nameParts[i]}%` },
              );
            }
          }),
        );
      }
    }

    if (dto.status) {
      switch (dto.status) {
        case EStatementStatus.DONE:
          query.andWhere('statements.flowCompletedAt IS NOT NULL');
          break;
        case EStatementStatus.REJECTED:
          query.andWhere('statements.rejectedAt IS NOT NULL');
          break;
        case EStatementStatus.IN_PROCESS:
          query.andWhere('statements.startedWorkAt IS NOT NULL');
          query.andWhere('statements.rejectedAt IS NULL');
          query.andWhere('statements.flowCompletedAt IS NULL');
          break;
        case EStatementStatus.CREATED:
          query.andWhere('statements.startedWorkAt IS NULL');
      }
    }
    if (dto.limit !== undefined) {
      query.take(dto.limit);
    }

    if (dto.offset !== undefined) {
      query.skip(dto.offset);
    }
  }

  async getEmployeeRegistry(spaceId: string, personId: string, dto: GetPersonStatementsDto) {
    const query = this.createRegistryQuery(spaceId);

    await this.applyRegistryFilters(query, dto, personId);

    const [data, total] = await query.getManyAndCount();

    return { data, total };
  }

  async getHrRegistry(spaceId: string, dto: GetPersonStatementsDto) {
    const query = this.createRegistryQuery(spaceId);

    await this.applyRegistryFilters(query, dto);

    const [data, total] = await query.getManyAndCount();

    return { data, total };
  }

  async setResponsible(spaceId: string, id: string, personId: string) {
    const statement = await this.repo.findOneBy({
      id,
    });
    if (!statement) throw new BadRequestException(StatementErrors.NOT_FOUND);
    if (statement.responsiblePersonId) throw new BadRequestException(StatementErrors.IS_TAKEN);
    const personCanTake = await this.repo.manager.existsBy(StatementResponsibleEntity, {
      organizationId: statement.organizationId,
      personId,
    });
    if (!personCanTake) throw new BadRequestException(StatementErrors.CANT_SET_RESPONSIBLE);
    statement.responsiblePersonId = personId;
    statement.startedWorkAt = new Date();
    await this.repo.save(statement);
    return this.findById(spaceId, id);
  }

  async loadAnswer(spaceId: string, id: string, dto: CreateStatementAnswerDto) {
    return this.repo.manager.transaction(async (em) => {
      const statement = await em.findOneBy(StatementEntity, {
        id,
      });
      if (!statement) throw new BadRequestException(StatementErrors.NOT_FOUND);

      const statementAnswer = em.create(StatementAnswerEntity, {
        fileId: dto.fileId,
        printFormFileId: dto.fileId,
      });
      const savedAnswer = await em.save(StatementAnswerEntity, statementAnswer);
      statement.answerId = savedAnswer.id;

      const now = new Date();
      statement.number = dto.number;
      if (statement.answerType === StatementAnswerType.SIGNED_AND_STAMPED_SCAN) {
        statement.flowCompletedAt = now;
      } else {
        statement.signerPersonId = dto.signerPersonId;
        statement.sendOnSigningAt = now;
      }
      await em.save(StatementEntity, statement);

      return this.findById(spaceId, id, em);
    });
  }

  async getSignatures(statement: StatementEntity, em: EntityManager) {
    const qesSignatures = await this.qesService.getSignatures(statement, em);
    const nqesSignatures = await this.nqesService.getSignatures(statement, em);
    const signatures: (QesEntity | NqesSignatureEntity)[] = [];

    // TODO: костыль для корректной работы формирования печатной формы справки
    // если не сделать так, после подписания УКЭП в печатной форме будет отображаться строка подписи УНЭП,
    // которую сотрудник не совершал

    // по хорошему отдельно подписи прикреплять к файлу запроса и справки,
    // а не к общей сущности с правки
    if (statement.answer) {
      signatures.push(...qesSignatures);
    } else {
      signatures.push(...nqesSignatures);
    }

    signatures.sort((s1, s2) => s1.signedAt.getTime() - s2.signedAt.getTime());
    return signatures;
  }

  signQes(spaceId: string, id: string, user: UserEntity, dto: SignQesDto) {
    return this.repo.manager.transaction(async (em) => {
      const statement = await this.findById(spaceId, id, em);
      if (!statement?.answer) {
        throw new InternalServerErrorException(`Не найдена прикрепленная справка`);
      }

      const answer = statement.answer;
      await this.qesService.signStatement({ ...dto, statement, answer, user }, em);
      const signatures = await this.getSignatures(statement, em);

      const newPrintFileId = await this.pdfService.updateSignaturesPage(statement, signatures);
      if (newPrintFileId !== statement.answer.printFormFileId) {
        await em.update(StatementAnswerEntity, statement.answerId, {
          printFormFileId: newPrintFileId,
        });
      }

      statement.flowCompletedAt = new Date();
      await em.save(StatementEntity, statement);

      return this.findById(spaceId, id, em);
    });
  }

  async delete(spaceId: string, id: string) {
    return this.repo.manager.transaction(async (em) => {
      const statement = await em.findOneBy(StatementEntity, { id });
      if (!statement) throw new NotFoundException(StatementErrors.NOT_FOUND);
      if (statement?.responsiblePersonId || statement.startedWorkAt)
        throw new BadRequestException('Нельзя удалить справку');
      const request = await em.findOneBy(StatementRequestEntity, { id: statement?.requestId });
      if (request) {
        await em.softDelete(StatementRequestEntity, {
          id: request.id,
        });
      }
      const answer = await em.findOneBy(StatementAnswerEntity, { id: statement?.requestId });
      if (answer) {
        await em.softDelete(StatementAnswerEntity, {
          id: answer.id,
        });
      }
      const r = await em.softDelete(StatementEntity, {
        id: statement.id,
        spaceId,
      });
      return r.affected;
    });
  }

  async rejectStatement(spaceId: string, id: string, dto: RejectStatementsDto) {
    const statement = await this.repo.findOneBy({
      id,
    });
    if (!statement) throw new BadRequestException(StatementErrors.NOT_FOUND);
    statement.rejectReason = dto.rejectReason;
    statement.rejectedAt = new Date();
    await this.repo.save(statement);
    return this.findById(spaceId, id);
  }
}

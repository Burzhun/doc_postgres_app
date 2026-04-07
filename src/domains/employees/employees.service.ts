import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { formatDate } from 'src/shared/lib/dates';
import { mimeTypes } from 'src/shared/lib/files';
import { getFullName } from 'src/shared/lib/person';
import { Brackets, EntityManager, Repository, SelectQueryBuilder } from 'typeorm';

import { FilesService } from '../../files/files.service';
import { TemplaterService } from '../../templater/templater.service';
import { DepartmentEntity } from '../departments/entities/department.entity';
import { InvitationsService } from '../invitations/invitations.service';
import { OrganizationEntity } from '../organizations/entities/organization.entity';
import { PersonEntity } from '../people/entities/person.entity';
import { PeopleService } from '../people/people.service';
import { PositionEntity } from '../positions/entities/position.entity';
import {
  SystemTemplatesSettingsEntity,
  SystemTemplateType,
} from '../spaces/entities/system-templates-settings.entity';
import { UserEntity } from '../users/entities/user.entity';

import { CreateEmployeeDto } from './dto/create-employee.dto';
import { CreatePersonAsEmployeeDto } from './dto/create-person-as-employee.dto';
import { GetEmployeesListParamsDto } from './dto/get-employees-list-params.dto';
import { InviteEmployeesDto } from './dto/invite-employees.dto';
import { MakeNqesDocumentDto } from './dto/make-nqes.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { EmployeeEntity } from './entities/employee.entity';

@Injectable()
export class EmployeesService {
  constructor(
    @InjectRepository(EmployeeEntity) private repo: Repository<EmployeeEntity>,
    @InjectRepository(PersonEntity) private peopleRepo: Repository<PersonEntity>,
    private invitationsService: InvitationsService,
    private templaterService: TemplaterService,
    private filesService: FilesService,
    private peopleService: PeopleService,
  ) {}

  private async validatePosition(
    id: string | undefined | null,
    spaceId: string,
    em: EntityManager,
  ) {
    if (!id) return true;
    const isExists = await em.existsBy(PositionEntity, {
      id,
      spaceId,
    });
    if (!isExists) {
      throw new BadRequestException('Такой должности не существует');
    }

    return true;
  }

  private async validateDepartment(
    id: string | undefined | null,
    spaceId: string,
    em: EntityManager,
  ) {
    if (!id) return true;
    const isExists = await em.existsBy(DepartmentEntity, {
      id,
      organization: {
        spaceId,
      },
    });
    if (!isExists) {
      throw new BadRequestException('Такого отдела не существует');
    }
  }

  private async validateOrganization(
    id: string | undefined | null,
    spaceId: string,
    em: EntityManager,
  ) {
    if (!id) return true;
    const isExists = await em.existsBy(OrganizationEntity, {
      id,
      spaceId,
    });
    if (!isExists) {
      throw new BadRequestException('Такой организации не существует');
    }
  }

  private async validatePerson(id: string, em: EntityManager) {
    const isExists = await em.existsBy(PersonEntity, {
      id,
    });
    if (!isExists) {
      throw new BadRequestException('Такого физ. лица не существует');
    }
  }

  async create(spaceId: string, dto: CreateEmployeeDto, em: EntityManager) {
    await this.validatePosition(dto.positionId, spaceId, em);
    await this.validateDepartment(dto.departmentId, spaceId, em);
    await this.validateOrganization(dto.organizationId, spaceId, em);
    await this.validatePerson(dto.personId, em);

    return em.save(em.create(EmployeeEntity, dto));
  }

  async createPersonWithEmployees(spaceId: string, dto: CreatePersonAsEmployeeDto) {
    return this.repo.manager.transaction(async (em) => {
      const person = await em.save(
        em.create(PersonEntity, {
          firstName: dto.firstName,
          lastName: dto.lastName,
          patronymic: dto.patronymic,
          email: dto.email,
          phoneNumber: dto.phoneNumber,
          inn: dto.inn,
          snils: dto.snils,
          passportSeries: dto.passportSeries,
          passportNumber: dto.passportNumber,
          birthDate: dto.birthdate,
          issueDate: dto.issueDate,
          issuer: dto.issuer,
          birthPlace: dto.birthPlace,
          departmentCode: dto.departmentCode,
          spaceId,
        }),
      );

      await Promise.allSettled(
        dto.employees.map((e) =>
          this.create(
            spaceId,
            {
              personId: person.id,
              organizationId: e.organizationId,
              departmentId: e.departmentId,
              positionId: e.positionId,
              dismissedDate: null,
              employmentDate: null,
            },
            em,
          ),
        ),
      );
    });
  }

  async update(id: string, spaceId: string, dto: UpdateEmployeeDto) {
    return this.repo.manager.transaction(async (em) => {
      const employee = await em.findOneBy(EmployeeEntity, {
        id,
        department: {
          organization: {
            spaceId,
          },
        },
      });

      if (!employee) {
        throw new NotFoundException('Такого сотрудника не существует');
      }

      if (dto.positionId) {
        await this.validatePosition(dto.positionId, spaceId, em);
      }

      if (dto.departmentId) {
        await this.validateDepartment(dto.departmentId, spaceId, em);
      }

      if (dto.organizationId) {
        await this.validateOrganization(dto.organizationId, spaceId, em);
      }

      return em.save(em.merge(EmployeeEntity, employee, dto));
    });
  }

  /**
   * Устанавливает или снимает дату увольнения сотрудника.
   * При увольнении последнего активного места работы — деактивирует пользователя.
   * При отмене увольнения — активирует пользователя обратно.
   *
   * @param employeeId - ID записи о трудоустройстве
   * @param spaceId - ID пространства для проверки принадлежности
   * @param dismissedDate - дата увольнения (ISO8601) или null для отмены
   * @returns данные о физлице с обновленными местами работы
   */
  async setDismissedDate(employeeId: string, spaceId: string, dismissedDate: string | null) {
    return this.repo.manager.transaction(async (em) => {
      const employee = await em.findOneBy(EmployeeEntity, {
        id: employeeId,
        department: {
          organization: {
            spaceId,
          },
        },
      });

      if (!employee) {
        throw new NotFoundException('Такого сотрудника не существует');
      }

      employee.dismissedDate = dismissedDate;

      await em.save(employee);

      await this.updateUserActiveStatus(employee.personId, em);

      return this.findByPersonId(spaceId, employee.personId);
    });
  }

  /**
   * Синхронизирует статус активности пользователя с наличием активных мест работы.
   * Если все employees имеют dismissedDate — пользователь деактивируется.
   * Если есть хотя бы один активный employee — пользователь активируется.
   *
   * @param personId - ID физлица
   * @param em - EntityManager транзакции
   */
  private async updateUserActiveStatus(personId: string, em: EntityManager) {
    const person = await em.findOne(PersonEntity, {
      where: { id: personId },
      relations: { user: true, employees: true },
    });

    if (!person?.user) return;

    const hasActiveEmployment = person.employees.some((e) => !e.dismissedDate);

    if (person.user.isActive !== hasActiveEmployment) {
      person.user.isActive = hasActiveEmployment;
      await em.save(person.user);
    }
  }

  private createListQuery(spaceId: string) {
    return this.peopleRepo
      .createQueryBuilder('pers')
      .leftJoin('pers.user', 'u')
      .leftJoin('pers.employees', 'e')
      .leftJoin('e.department', 'dep')
      .leftJoin('e.organization', 'org')
      .leftJoin('e.position', 'pos')
      .loadRelationCountAndMap(
        'pers.nqesCertificatesCount',
        'pers.nqesCertificates',
        'nqesCertificate',
        (qb) =>
          qb
            .where('nqesCertificate.valid_from < NOW()')
            .andWhere('nqesCertificate.valid_to > NOW()'),
      )
      .select([
        'e.id',
        'e.dismissedDate',
        'e.createdAt',
        'dep.id',
        'dep.name',
        'org.id',
        'org.shortName',
        'pos.id',
        'pos.name',
        'pers.id',
        'pers.firstName',
        'pers.lastName',
        'pers.patronymic',
        'pers.inn',
        'pers.snils',
        'pers.passportSeries',
        'pers.passportNumber',
        'pers.departmentCode',
        'pers.issueDate',
        'pers.createdAt',
        'pers.birthDate',
        'pers.issuer',
        'u.id',
        'u.role',
      ])
      .where(
        new Brackets((qb) => {
          qb.where('org.spaceId = :spaceId', { spaceId }).orWhere('u.spaceId = :userSpaceId', {
            userSpaceId: spaceId,
          });
        }),
      );
  }

  async applyListFilters(
    query: SelectQueryBuilder<PersonEntity>,
    dto: GetEmployeesListParamsDto,
    userId?: string,
  ) {
    let allowedOrganizationsIds: string[] | null = null;

    if (userId) {
      const filledUser = await this.repo.manager.findOne(UserEntity, {
        where: {
          id: userId,
        },
        relations: {
          person: {
            employees: true,
          },
        },
      });

      if (!filledUser) throw new InternalServerErrorException();

      allowedOrganizationsIds = Array.from(
        new Set(filledUser.person!.employees!.map((e) => e.organizationId)),
      );

      query.andWhere('pers.id <> :currentUserPersonId', {
        currentUserPersonId: filledUser.personId,
      });
    }

    if (allowedOrganizationsIds) {
      if (allowedOrganizationsIds.length) {
        query.andWhere('org.id in (:...allowedOrganizationsIds)', { allowedOrganizationsIds });
      } else {
        query.andWhere('false');
      }
    }

    if (dto.organizationId) {
      query.andWhere('org.id = :organizationId', { organizationId: dto.organizationId });
    }

    if (dto.departmentId) {
      query.andWhere('dep.id = :departmentId', { departmentId: dto.departmentId });
    }

    if (dto.positionId) {
      query.andWhere('pos.id = :positionId', { positionId: dto.positionId });
    }

    if (dto.status) {
      if (dto.status === 'ACTIVE') {
        query.andWhere('e.dismissedDate is null');
      } else if (dto.status === 'DISMISSED') {
        query.andWhere('e.dismissedDate is not null');
      }
    }

    if (dto.personId) {
      query.andWhere('pers.id = :personId', { personId: dto.personId });
    }

    if (dto.documentNumber) {
      query.andWhere(
        new Brackets((qb) => {
          qb.where('pers.inn ILIKE :documentNumberInn', {
            documentNumberInn: `%${dto.documentNumber}%`,
          })
            .orWhere('pers.snils ILIKE :documentNumberSnils', {
              documentNumberSnils: `%${dto.documentNumber}%`,
            })
            .orWhere(
              'CONCAT(pers.passportSeries, pers.passportNumber) ILIKE :documentNumberPassport',
              {
                documentNumberPassport: `%${dto.documentNumber}%`,
              },
            );
        }),
      );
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

    if (dto.hasCertificates !== undefined) {
      const certSubQuery = query
        .subQuery()
        .select('1')
        .from('nqes_certificates', 'nc')
        .where('nc.person_id = pers.id')
        .andWhere('nc.valid_from < NOW()')
        .andWhere('nc.valid_to > NOW()')
        .getQuery();
      query.andWhere(`${dto.hasCertificates ? 'EXISTS' : 'NOT EXISTS'} ${certSubQuery}`);
    }

    if (dto.userExists !== undefined) {
      query.andWhere(dto.userExists ? 'u.id is not null' : 'u.id is null');
    }

    if (dto.userRole) {
      query.andWhere('u.role = :role', { role: dto.userRole });
    }

    if (dto.offset) {
      query.skip(dto.offset);
    }

    if (dto.limit) {
      query.take(dto.limit);
    }

    query.orderBy('pers.createdAt', 'DESC').addOrderBy('e.createdAt', 'DESC');
  }

  async findAll(spaceId: string, dto: GetEmployeesListParamsDto) {
    const query = this.createListQuery(spaceId);
    await this.applyListFilters(query, dto);

    const [data, total] = await query.getManyAndCount();
    return { data, total };
  }

  async findByPersonId(spaceId: string, id: string) {
    const person = await this.peopleService.findById(spaceId, id);

    return person;
  }

  async sendInvitations(spaceId: string, dto: InviteEmployeesDto) {
    await this.invitationsService.invitePersons(spaceId, dto.personsIds, dto.notifyChannel);
  }

  async findColleagues(user: UserEntity, dto: GetEmployeesListParamsDto) {
    const query = this.createListQuery(user.spaceId);
    await this.applyListFilters(query, dto, user.id);

    const [data, total] = await query.getManyAndCount();
    return { data, total };
  }

  async makeNqesIssueApplication(spaceId: string, dto: MakeNqesDocumentDto) {
    return await this.repo.manager.transaction(async (em) => {
      const template = await em.findOne(SystemTemplatesSettingsEntity, {
        where: {
          spaceId,
          key: SystemTemplateType.NQES_APPLICATION_TEMPLATE,
        },
      });
      if (!template?.fileId) throw new BadRequestException(`Нет шаблона в системных настройках`);
      const employee = await em.findOne(EmployeeEntity, {
        where: {
          id: dto.employeeId,
        },
        relations: {
          person: true,
          position: true,
          organization: {
            topManager: true,
          },
        },
      });
      if (!employee) throw new BadRequestException(`Работник не найден`);
      const person = employee.person;
      const fileData = await this.filesService.getFileById(template.fileId, em);
      const templateFileResponse = await fileData.body.transformToByteArray();
      const templateFileBuf = Buffer.from(templateFileResponse.buffer);

      const organization = employee.organization;
      if (!organization) throw new BadRequestException(`Организация не найдена`);
      const organizationManager = organization.topManager;
      //TODO: Добавить получение должности руководителя
      const topManager = await em.findOne(EmployeeEntity, {
        where: {
          organizationId: organization.id,
          personId: organizationManager?.id,
        },
        relations: {
          position: true,
        },
      });

      if (!organizationManager || !topManager)
        throw new BadRequestException(`У организации нет лица, действующего без доверенности`);

      const templateData = {
        topManagerPosition: topManager.position?.name || '',
        organizationName: organization?.name || '',
        topManagerFullName: getFullName(organizationManager),

        employeeLastName: person.lastName,
        employeeFirstName: person.firstName,
        employeePatronymic: person.patronymic || '',
        employeePosition: employee?.position?.name || '',
        employeeEmail: person.email || '',
        employeePhone: person.phoneNumber || '',
        date: formatDate(new Date()),
      };
      const fillResult = await this.templaterService.fill(templateFileBuf, templateData);
      if (!fillResult.result)
        throw new BadRequestException(`Произошла ошибка при формировании документа`);
      await this.filesService.uploadFileAsBuffer(
        fillResult.result,
        fileData.filename,
        mimeTypes.docx,
        em,
      );
      return {
        data: fillResult.result,
        fileName: `${getFullName(person)} заявление на выпуск УНЭП.docx`,
      };
    });

    //employee.
  }
}

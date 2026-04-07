import { MemoryStoredFile } from 'nestjs-form-data';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DeepPartial,
  EntityManager,
  FindOneOptions,
  In,
  IsNull,
  Not,
  Repository,
  SelectQueryBuilder,
} from 'typeorm';

import { FileEntity } from '../../../files/entities/file.entity';
import { FilesService } from '../../../files/files.service';
import { MailService } from '../../../mail/mail.service';
import { applyFIOFilter } from '../../../shared/db/fio-filter';
import { getFullName } from '../../../shared/lib/person';
import { getFormDataFilename } from '../../../shared/lib/utils';
import { SmsService } from '../../../sms/sms.service';
import { DepartmentEntity } from '../../departments/entities/department.entity';
import { DocumentEntity, DocumentStatus } from '../../documents/entities/document.entity';
import { EmployeeEntity } from '../../employees/entities/employee.entity';
import { InvitationEntity, InvitationType } from '../../invitations/entities/invitation.entity';
import { InvitationsService } from '../../invitations/invitations.service';
import { NqesCertificateEntity } from '../../nqes/entities/nqes-certificate.entity';
import { NqesRegisterRequestEntity } from '../../nqes/entities/nqes-register-request.entity';
import { OrganizationEntity } from '../../organizations/entities/organization.entity';
import { PersonEntity } from '../../people/entities/person.entity';
import { PersonalDocumentTypeEntity } from '../../personal-documents-types/entities/personal-documents-type.entity';
import { PositionEntity } from '../../positions/entities/position.entity';
import { SesService } from '../../signatures/ses.service';
import { UserEntity } from '../../users/entities/user.entity';
import { HiringProcessErrors, HiringProcessMessages } from '../hiring.constants';

import { AddPersonalDocumentDto } from './dto/add-personal-document.dto';
import { CheckDocumentDecision, CheckDocumentsDto } from './dto/check-documents.dto';
import { CreateHiringProcessDto } from './dto/create-hiring-process.dto';
import { GetHiringProcessesListDto } from './dto/get-hiring-process.dto';
import { HiringProcessDocumentsListDto } from './dto/set-documents-list.dto';
import { HiringProcessRegulationsListDto } from './dto/set-regulations-list.dto';
import { UpdateHiringProcessDto } from './dto/update-hiring-process.dto';
import { CandidateEntity } from './entities/candidate.entity';
import {
  HiringProcessEntity,
  HiringProcessStatus,
  NotifyChannel,
} from './entities/hiring-process.entity';
import { HiringProcessPersonalDocumentEntity } from './entities/hiring-process-personal-document.entity';
import { HiringProcessRegulationEntity } from './entities/hiring-process-regulation.entity';

@Injectable()
export class HiringProcessService {
  constructor(
    @InjectRepository(HiringProcessEntity)
    private repo: Repository<HiringProcessEntity>,
    @InjectRepository(CandidateEntity)
    private candidateRepo: Repository<CandidateEntity>,
    private configService: ConfigService,
    private smsService: SmsService,
    private mailService: MailService,
    private filesService: FilesService,
    private invitationsService: InvitationsService,
    private sesService: SesService,
  ) {}

  checkIsDocumentRequiresCandidateAction(doc: DocumentEntity, candidateId: string) {
    const currentStage = doc?.route?.stages?.find((s) => !!s.startedAt && !s.completedAt);
    if (!currentStage) return false;

    const candidateParticipant = currentStage?.participants?.find(
      (p) => p.user?.hiringCandidateId === candidateId,
    );
    if (!candidateParticipant) return false;

    return !Boolean(
      candidateParticipant.approvedAt ||
        candidateParticipant.processedAt ||
        candidateParticipant.reviewedAt ||
        candidateParticipant.signedAt,
    );
  }

  async findById(id: string, em?: EntityManager) {
    const query: FindOneOptions<HiringProcessEntity> = {
      where: { id },
      relations: {
        organization: true,
        department: true,
        candidate: {
          user: true,
          nqesRegisterRequests: true,
          nqesCertificates: true,
          consentPdnFile: true,
          nqesApplicationFile: true,
          passportScanFile: true,
        },
        responsiblePerson: true,
        position: true,
        regulations: {
          document: {
            documentType: true,
            printFormFile: true,
          },
          sesSignature: true,
        },
        requiredDocuments: {
          documentType: true,
          file: true,
        },
        hiringDocumentsGroup: {
          documents: {
            documentType: true,
            route: {
              stages: { participants: { user: { hiringCandidate: true } } },
            },
          },
          organization: true,
        },
        attachments: true,
      },
      order: {
        requiredDocuments: {
          documentType: {
            createdAt: 'DESC',
          },
        },
        regulations: {
          document: {
            date: 'ASC',
          },
        },
      },
    };
    const process = em
      ? await em.findOne(HiringProcessEntity, query)
      : await this.repo.findOne(query);
    if (!process) throw new NotFoundException(HiringProcessErrors.PROCESS_NOT_FOUND);

    for (const doc of process.hiringDocumentsGroup?.documents ?? []) {
      (doc as DocumentEntity & { requiresCandidateAction: boolean }).requiresCandidateAction =
        this.checkIsDocumentRequiresCandidateAction(doc, process.candidateId);
    }

    return process;
  }

  async findByInvitationId(invitationId: string) {
    const invitation = await this.repo.manager.findOne(InvitationEntity, {
      where: {
        id: invitationId,
      },
      relations: {
        hiringProcess: {
          organization: true,
          department: true,
          candidate: {
            user: true,
          },
          responsiblePerson: true,
          position: true,
          requiredDocuments: {
            documentType: true,
          },
          attachments: true,
          regulations: true,
          hiringDocuments: true,
        },
      },
    });

    if (!invitation || !invitation.hiringProcess) {
      throw new NotFoundException(HiringProcessErrors.BAD_INVITATION);
    }

    return invitation.hiringProcess;
  }

  private async applyRegistryFilters(
    query: SelectQueryBuilder<HiringProcessEntity>,
    {
      status,
      organizationId,
      departmentId,
      positionId,
      candidateName,
      responsiblePersonName,
      startDateFrom,
      startDateTo,
      limit,
      offset,
    }: GetHiringProcessesListDto,
  ) {
    if (status) {
      query.andWhere('hiringProcess.status = :status', { status });
    }

    if (organizationId) {
      query.andWhere('hiringProcess.organizationId = :organizationId', {
        organizationId,
      });
    }

    if (departmentId) {
      query.andWhere('hiringProcess.departmentId = :departmentId', {
        departmentId,
      });
    }

    if (positionId) {
      query.andWhere('hiringProcess.positionId = :positionId', {
        positionId,
      });
    }

    if (startDateFrom) {
      query.andWhere('hiringProcess.startDate <= :startDateFrom', { startDateFrom });
    }

    if (startDateTo) {
      query.andWhere('hiringProcess.startDate >= :startDateFrom', { startDateTo });
    }

    if (candidateName) {
      applyFIOFilter(query, 'candidate', candidateName);
    }

    if (responsiblePersonName) {
      applyFIOFilter(query, 'responsiblePerson', responsiblePersonName);
    }

    query.take(limit || 20);
    query.skip(offset || 0);
    query.orderBy('hiringProcess.createdAt', 'DESC');
  }

  private createRegistryQuery(spaceId: string) {
    return this.repo
      .createQueryBuilder('hiringProcess')
      .leftJoin('hiringProcess.organization', 'organization')
      .leftJoin('hiringProcess.department', 'department')
      .leftJoin('hiringProcess.candidate', 'candidate')
      .leftJoin('hiringProcess.responsiblePerson', 'responsiblePerson')
      .leftJoin('hiringProcess.position', 'position')
      .where('hiringProcess.space_id = :spaceId', { spaceId })
      .select([
        'hiringProcess.id',
        'hiringProcess.startDate',
        'hiringProcess.status',
        'position.id',
        'position.name',
        'responsiblePerson.id',
        'responsiblePerson.firstName',
        'responsiblePerson.lastName',
        'responsiblePerson.patronymic',
        'candidate.id',
        'candidate.firstName',
        'candidate.lastName',
        'candidate.patronymic',
        'department.id',
        'department.name',
        'organization.id',
        'organization.shortName',
        'hiringProcess.createdAt',
      ]);
  }

  async findAll(spaceId: string, dto: GetHiringProcessesListDto) {
    const query = this.createRegistryQuery(spaceId);
    await this.applyRegistryFilters(query, dto);

    const [data, total] = await query.getManyAndCount();
    return { data, total };
  }

  async create(spaceId: string, dto: CreateHiringProcessDto) {
    return this.repo.manager.transaction(async (em) => {
      const organizationExists = await em.existsBy(OrganizationEntity, {
        id: dto.organizationId,
      });
      if (!organizationExists) {
        throw new BadRequestException(HiringProcessErrors.ORGANIZATION_NOT_FOUND);
      }

      const responsiblePersonExists = await em.existsBy(PersonEntity, {
        id: dto.responsiblePersonId,
      });
      if (!responsiblePersonExists) {
        throw new BadRequestException(HiringProcessErrors.RESPONSIBLE_PERSON_NOT_FOUND);
      }

      const departmentExists = await em.existsBy(DepartmentEntity, {
        id: dto.departmentId,
      });
      if (!departmentExists) {
        throw new BadRequestException(HiringProcessErrors.DEPARTMENT_NOT_FOUND);
      }

      const positionExists = await em.existsBy(PositionEntity, {
        id: dto.positionId,
      });
      if (!positionExists) {
        throw new BadRequestException(HiringProcessErrors.POSITION_NOT_FOUND);
      }

      const newCandidate = await em.save(
        em.create(CandidateEntity, {
          spaceId,
          firstName: dto.firstName,
          lastName: dto.lastName,
          patronymic: dto.patronymic,
          noPatronymic: dto.noPatronymic,
          email: dto.email,
          phoneNumber: dto.phone,
        }),
      );
      const newHiringProcess = em.create(HiringProcessEntity, {
        spaceId,
        organizationId: dto.organizationId,
        departmentId: dto.departmentId,
        positionId: dto.positionId,
        responsiblePersonId: dto.responsiblePersonId,
        startDate: dto.startDate,
        notifyChannel: dto.notifyChannel,
        candidateId: newCandidate.id,
        status: HiringProcessStatus.DRAFT,
      });
      const saved = await em.save(newHiringProcess);
      return this.findById(saved.id, em);
    });
  }

  async update(id: string, dto: UpdateHiringProcessDto) {
    return await this.repo.manager.transaction(async (em) => {
      const hiringProcess = await em.findOne(HiringProcessEntity, {
        where: { id },
        relations: {
          candidate: {
            nqesRegisterRequests: true,
            nqesCertificates: true,
          },
        },
      });
      if (!hiringProcess) throw new NotFoundException(HiringProcessErrors.PROCESS_NOT_FOUND);
      if (hiringProcess.candidate?.nqesRegisterRequests?.length) {
        throw new BadRequestException(HiringProcessErrors.NQES_ALREADY_ISSUING);
      }
      if (hiringProcess.candidate?.nqesCertificates?.length) {
        throw new BadRequestException(HiringProcessErrors.NQES_ALREADY_ISSUED);
      }

      if (dto.organizationId && dto.organizationId !== hiringProcess.organizationId) {
        const organizationExists = await em.existsBy(OrganizationEntity, {
          id: dto.organizationId,
        });

        if (!organizationExists) {
          throw new BadRequestException(HiringProcessErrors.ORGANIZATION_NOT_FOUND);
        }
      }

      if (dto.departmentId && dto.departmentId !== hiringProcess.departmentId) {
        const departmentExists = await em.existsBy(DepartmentEntity, {
          id: dto.departmentId,
        });

        if (!departmentExists) {
          throw new BadRequestException(HiringProcessErrors.DEPARTMENT_NOT_FOUND);
        }
      }

      if (dto.positionId && dto.positionId !== hiringProcess.positionId) {
        const positionExists = await em.existsBy(PositionEntity, {
          id: dto.positionId,
        });

        if (!positionExists) throw new BadRequestException(HiringProcessErrors.POSITION_NOT_FOUND);
      }

      if (
        dto.responsiblePersonId &&
        dto.responsiblePersonId !== hiringProcess.responsiblePersonId
      ) {
        const responsiblePersonExists = await em.existsBy(PersonEntity, {
          id: dto.responsiblePersonId,
        });
        if (!responsiblePersonExists) {
          throw new BadRequestException(HiringProcessErrors.RESPONSIBLE_PERSON_NOT_FOUND);
        }
      }

      // Обновляем только переданные поля процесса
      if (dto.organizationId !== undefined) hiringProcess.organizationId = dto.organizationId;
      if (dto.departmentId !== undefined) hiringProcess.departmentId = dto.departmentId;
      if (dto.positionId !== undefined) hiringProcess.positionId = dto.positionId;
      if (dto.responsiblePersonId !== undefined)
        hiringProcess.responsiblePersonId = dto.responsiblePersonId;
      if (dto.startDate !== undefined) hiringProcess.startDate = new Date(dto.startDate);
      if (dto.notifyChannel !== undefined) hiringProcess.notifyChannel = dto.notifyChannel;

      const candidate = hiringProcess.candidate!;
      delete candidate.nqesRegisterRequests;

      // Обновляем только переданные поля кандидата
      if (dto.firstName !== undefined) candidate.firstName = dto.firstName;
      if (dto.lastName !== undefined) candidate.lastName = dto.lastName;
      if (dto.patronymic !== undefined) candidate.patronymic = dto.patronymic;
      if (dto.noPatronymic !== undefined) candidate.noPatronymic = dto.noPatronymic;
      if (dto.email !== undefined) candidate.email = dto.email;
      if (dto.phone !== undefined) candidate.phoneNumber = dto.phone;
      if (dto.birthDate !== undefined) candidate.birthDate = new Date(dto.birthDate);
      if (dto.gender !== undefined) candidate.gender = dto.gender;
      if (dto.passportSeries !== undefined) candidate.passportSeries = dto.passportSeries;
      if (dto.passportNumber !== undefined) candidate.passportNumber = dto.passportNumber;
      if (dto.issuer !== undefined) candidate.passportIssuer = dto.issuer;
      if (dto.departmentCode !== undefined) candidate.passportDepartmentCode = dto.departmentCode;
      if (dto.birthPlace !== undefined) candidate.birthPlace = dto.birthPlace;
      if (dto.inn !== undefined) candidate.inn = dto.inn;
      if (dto.snils !== undefined) candidate.snils = dto.snils;
      if (dto.issueDate !== undefined) {
        candidate.passportIssueDate = dto.issueDate ? new Date(dto.issueDate) : null;
      }

      await em.save(candidate);
      await em.save(hiringProcess);
      return this.findById(hiringProcess.id, em);
    });
  }

  async sendInvitation(spaceId: string, id: string) {
    return await this.repo.manager.transaction(async (em) => {
      const hiringProcess = await em.findOne(HiringProcessEntity, {
        where: { id },
        relations: {
          candidate: true,
        },
      });

      if (!hiringProcess) throw new NotFoundException(HiringProcessErrors.PROCESS_NOT_FOUND);

      await this.invitationsService.inviteHiringCandidate(hiringProcess, em);
      await em.save(hiringProcess);

      return this.findById(id, em);
    });
  }

  async checkDocuments(id: string, dto: CheckDocumentsDto) {
    const hiringProcess = await this.repo.findOne({
      where: { id },
      relations: { candidate: true },
    });
    if (!hiringProcess) throw new NotFoundException(HiringProcessErrors.PROCESS_NOT_FOUND);
    if (!hiringProcess.requiredDocumentsRequestedAt) {
      throw new BadRequestException(HiringProcessErrors.REQUIRED_DOCUMENTS_NOT_REQUESTED);
    }
    if (hiringProcess.requiredDocumentsSkippedAt) {
      throw new BadRequestException(HiringProcessErrors.REQUIRED_DOCUMENTS_SKIPPED);
    }
    if (hiringProcess.requiredDocumentsAcceptedAt) {
      throw new BadRequestException(HiringProcessErrors.REQUIRED_DOCUMENTS_ACCEPTED);
    }

    if (dto.decision === CheckDocumentDecision.APPROVE) {
      hiringProcess.rejectedDocumentsIds = [];
      hiringProcess.requiredDocumentsRejectComment = '';
      hiringProcess.requiredDocumentsAcceptedAt = new Date();
      hiringProcess.status = HiringProcessStatus.DOCUMENTS_APPROVED;
    } else {
      if (!dto.rejectedDocumentIds?.length) {
        throw new BadRequestException(HiringProcessErrors.DOCUMENTS_LIST_EMPTY);
      }
      hiringProcess.rejectedDocumentsIds = dto.rejectedDocumentIds;
      hiringProcess.requiredDocumentsRejectComment = dto.comment || '';
      hiringProcess.status = HiringProcessStatus.DOCUMENTS_REJECTED;
      const message = HiringProcessErrors.CHECK_DOCUMENTS;
      await this.sendMessage(hiringProcess, message);
    }
    await this.repo.save(hiringProcess);
    return await this.findById(id);
  }

  async requestDocuments(id: string) {
    const hiringProcess = await this.findById(id);

    if (!hiringProcess) throw new NotFoundException(HiringProcessErrors.PROCESS_NOT_FOUND);

    if (!hiringProcess.requiredDocuments?.length) {
      throw new BadRequestException(HiringProcessErrors.DOCUMENTS_LIST_NOT_SET);
    }

    const message = HiringProcessMessages.LOAD_DOCUMENTS;
    await this.sendMessage(hiringProcess, message);

    hiringProcess.status = HiringProcessStatus.DOCUMENTS_REQUESTED;
    hiringProcess.requiredDocumentsRequestedAt = new Date();

    await this.repo.save(hiringProcess);
    return hiringProcess;
  }

  async sendMessage(hiringProcess: HiringProcessEntity, message: string) {
    const type =
      hiringProcess.notifyChannel === NotifyChannel.EMAIL
        ? InvitationType.EMAIL
        : InvitationType.SMS;

    const link = `${this.configService.get<string>('FRONTEND_HOST')!}/hiring/process/${hiringProcess.id}`;

    if (type === InvitationType.SMS) {
      if (!hiringProcess.candidate!.phoneNumber) {
        throw new BadRequestException(HiringProcessErrors.PHONE_EMPTY);
      }

      await this.smsService.sendSMS(hiringProcess.candidate!.phoneNumber, `${message} ${link}`);
    } else {
      if (!hiringProcess.candidate!.email) {
        throw new BadRequestException(HiringProcessErrors.EMAIL_EMPTY);
      }

      await this.mailService.sendMail({
        to: hiringProcess.candidate!.email,
        subject: 'Трудоустройство в КЭДО',
        text: `${message}\n${link}`,
      });
    }
  }

  async skipDocumentsStage(id: string) {
    const hiringProcess = await this.findById(id);
    if (!hiringProcess) throw new NotFoundException(HiringProcessErrors.PROCESS_NOT_FOUND);
    if (hiringProcess.requiredDocumentsRequestedAt) {
      throw new BadRequestException(HiringProcessErrors.DOCUMENTS_SKIP_NOT_AVAILABLE);
    }

    await this.repo.manager.delete(HiringProcessPersonalDocumentEntity, {
      hiringProcessId: id,
    });

    hiringProcess.requiredDocuments = [];
    hiringProcess.status = HiringProcessStatus.DOCUMENTS_APPROVED;
    hiringProcess.requiredDocumentsSkippedAt = new Date();

    await this.repo.save(hiringProcess);
    return hiringProcess;
  }

  async cancelProcess(id: string) {
    const hiringProcess = await this.findById(id);

    if (!hiringProcess) throw new NotFoundException(HiringProcessErrors.PROCESS_NOT_FOUND);

    if (hiringProcess.status === HiringProcessStatus.COMPLETED || !!hiringProcess.finishedAt) {
      throw new BadRequestException(HiringProcessErrors.CANT_CANCEL_COMPLETED_PROCESS);
    }

    hiringProcess.status = HiringProcessStatus.CANCELLED;
    hiringProcess.cancelledAt = new Date();
    await this.repo.save(hiringProcess);

    return hiringProcess;
  }

  async signAgreement(id: string) {
    const hiringProcess = await this.findById(id);

    if (!hiringProcess) throw new NotFoundException(HiringProcessErrors.PROCESS_NOT_FOUND);

    // TODO: подписать ПЭП файл соглашения

    hiringProcess.agreementSignedAt = new Date();
    await this.repo.save(hiringProcess);

    return hiringProcess;
  }

  async sendRegulations(id: string) {
    const hiringProcess = await this.findById(id);

    if (!hiringProcess) throw new NotFoundException(HiringProcessErrors.PROCESS_NOT_FOUND);
    if (!hiringProcess.regulations?.length) {
      throw new BadRequestException(HiringProcessErrors.REGUATIONS_LIST_NOT_SET);
    }

    await this.sendMessage(hiringProcess, HiringProcessMessages.CHECK_OUT_REGULATIONS);
    hiringProcess.status = HiringProcessStatus.REGULATIONS_SENT;
    hiringProcess.regulationsRequestedAt = new Date();
    await this.repo.save(hiringProcess);

    return hiringProcess;
  }

  async skipRegulationsStage(id: string) {
    return this.repo.manager.transaction(async (em) => {
      const hiringProcess = await em.findOneBy(HiringProcessEntity, { id });

      if (!hiringProcess) throw new NotFoundException(HiringProcessErrors.PROCESS_NOT_FOUND);

      if (hiringProcess.regulationsRequestedAt) {
        throw new BadRequestException(HiringProcessErrors.REGUATIONS_SKIP_NOT_AVAILABLE);
      }

      await em.delete(HiringProcessRegulationEntity, { hiringProcessId: id });
      hiringProcess.regulations = [];
      hiringProcess.status = HiringProcessStatus.REGULATIONS_CONFIRMED;
      hiringProcess.regulationsSkippedAt = new Date();
      await em.save(hiringProcess);

      return this.findById(id, em);
    });
  }

  async addAttachment(id: string, file: MemoryStoredFile) {
    return await this.repo.manager.transaction(async (em) => {
      const hiringProcess = await em.findOne(HiringProcessEntity, {
        where: { id },
        relations: { attachments: true },
      });
      if (!hiringProcess) throw new NotFoundException(HiringProcessErrors.PROCESS_NOT_FOUND);
      const fileName = getFormDataFilename(file.originalName);

      const fileEntity = await this.filesService.uploadFileAsBuffer(
        file.buffer,
        fileName,
        file.mimeType,
        em,
      );
      if (!hiringProcess.attachments) {
        hiringProcess.attachments = [fileEntity];
      } else {
        hiringProcess.attachments.push(fileEntity);
      }
      await em.save(hiringProcess);
      return await this.findById(id, em);
    });
  }

  async removeAttachment(id: string, fileId: string) {
    const hiringProcess = await this.findById(id);
    if (!hiringProcess) throw new NotFoundException(HiringProcessErrors.PROCESS_NOT_FOUND);

    const attachments = hiringProcess.attachments;
    if (!attachments?.find((at) => at.id === fileId)) {
      throw new BadRequestException(HiringProcessErrors.FILE_NOT_FOUND);
    }

    hiringProcess.attachments = attachments.filter((at) => at.id !== fileId);
    await this.repo.save(hiringProcess);
    await this.filesService.deleteS3File(fileId);

    return hiringProcess;
  }

  async addPersonalFile(processId: string, dto: AddPersonalDocumentDto) {
    return await this.repo.manager.transaction(async (em) => {
      const hiringProcess = await em.findOne(HiringProcessEntity, {
        where: { id: processId },
        relations: {
          candidate: true,
          responsiblePerson: true,
          requiredDocuments: true,
        },
      });
      if (!hiringProcess) throw new NotFoundException(HiringProcessErrors.PROCESS_NOT_FOUND);

      if (!hiringProcess.responsiblePerson?.email) {
        throw new BadRequestException('Не указан ответственный');
      }
      if (!hiringProcess.candidate) {
        throw new NotFoundException('Не найден кандидат');
      }

      const fileEntity = await this.filesService.uploadFileAsBuffer(
        dto.file.buffer,
        dto.filename,
        dto.file.mimeType,
        em,
      );

      const i = hiringProcess.requiredDocuments!.findIndex(
        (t) => t.documentTypeId === dto.personalDocumentTypeId,
      );
      if (i >= 0) {
        if (hiringProcess.requiredDocuments![i].fileId) {
          await this.filesService.deleteS3File(hiringProcess.requiredDocuments![i].fileId!);
        }
        hiringProcess.requiredDocuments![i].fileId = fileEntity.id;
      } else {
        throw new BadRequestException(HiringProcessErrors.FILE_NOT_REQUIRED);
      }

      // если загружен последний файл сканов документов, процесс идет дальше
      if (!hiringProcess.requiredDocuments!.find((pt) => !pt.fileId)) {
        hiringProcess.status = HiringProcessStatus.DOCUMENTS_SUBMITTED;
        const link = `${this.configService.get<string>('FRONTEND_HOST')!}/hr/hiring/processes/${processId}`;

        const candidateFullName = getFullName(
          {
            firstName: hiringProcess.candidate!.firstName!,
            lastName: hiringProcess.candidate!.lastName!,
            patronymic: hiringProcess.candidate!.patronymic,
          },
          true,
        );

        await this.mailService.sendMail({
          to: hiringProcess.responsiblePerson?.email,
          subject: `Трудоустройство: ${candidateFullName}`,
          text: `Сотрудник загрузил все сканы запрашиваемых документов. Требуется проверка.\n${link}`,
        });
      }

      hiringProcess.rejectedDocumentsIds = hiringProcess.rejectedDocumentsIds.filter(
        (id) => id !== dto.personalDocumentTypeId,
      );

      await em.save(hiringProcess);
      return await this.findById(processId, em);
    });
  }

  async removePersonalFile(processId: string, documentTypeId: string) {
    return await this.repo.manager.transaction(async (em) => {
      const hiringProcess = await em.findOne(HiringProcessEntity, {
        where: { id: processId },
        relations: {
          requiredDocuments: {
            documentType: true,
          },
        },
      });
      if (!hiringProcess) throw new NotFoundException(HiringProcessErrors.PROCESS_NOT_FOUND);
      if (hiringProcess.requiredDocumentsAcceptedAt) {
        throw new NotFoundException('Невозможно удалить уже принятый файл');
      }

      const item = hiringProcess.requiredDocuments!.find(
        (d) => d.documentTypeId === documentTypeId,
      );
      if (!item) {
        throw new NotFoundException(HiringProcessErrors.DOCUMENT_TYPE_NOT_FOUND);
      }

      if (!item.fileId) {
        throw new BadRequestException(HiringProcessErrors.REQUIRED_DOCUMENT_FILE_NOT_FOUND);
      }

      const fileId = item.fileId;
      await this.filesService.deleteS3File(fileId);
      item.file = null;
      item.fileId = null;
      await em.save(item);
      await em.delete(FileEntity, { id: fileId });

      return this.findById(processId, em);
    });
  }

  async setDocumentsList(id: string, dto: HiringProcessDocumentsListDto) {
    const hiringProcess = await this.repo.findOne({
      where: { id },
      relations: {
        requiredDocuments: true,
      },
    });

    if (!hiringProcess) {
      throw new NotFoundException(HiringProcessErrors.PROCESS_NOT_FOUND);
    }
    if (hiringProcess.requiredDocuments!.find((pt) => pt.fileId)) {
      throw new NotFoundException(HiringProcessErrors.EDIT_LOADED_FILES);
    }
    const personalDocumentTypes = await this.repo.manager.find(PersonalDocumentTypeEntity, {
      where: {
        id: In(dto.documentIds),
      },
      select: {
        id: true,
      },
    });
    const personalDocumentTypesIds = personalDocumentTypes.map((t) => t.id);
    const notFoundIds = dto.documentIds.filter((id) => !personalDocumentTypesIds.includes(id));
    if (notFoundIds.length) {
      throw new BadRequestException(
        HiringProcessErrors.DOCUMENT_TYPES_NOT_FOUND.replace('{ids}', notFoundIds.join(',')),
      );
    }
    const newRequiredDocuments: HiringProcessPersonalDocumentEntity[] = [];
    personalDocumentTypesIds.forEach((documentTypeId) => {
      newRequiredDocuments.push(
        this.repo.manager.create(HiringProcessPersonalDocumentEntity, {
          documentTypeId: documentTypeId,
          hiringProcessId: id,
        }),
      );
    });

    await this.repo.manager.delete(HiringProcessPersonalDocumentEntity, {
      hiringProcessId: id,
    });
    hiringProcess.requiredDocuments = newRequiredDocuments;
    await this.repo.save(hiringProcess);

    return await this.findById(id);
  }

  async setRegulationsList(id: string, dto: HiringProcessRegulationsListDto) {
    return this.repo.manager.transaction(async (em) => {
      const hiringProcess = await em.findOne(HiringProcessEntity, {
        where: { id },
        relations: {
          regulations: true,
        },
      });

      if (!hiringProcess) {
        throw new NotFoundException(HiringProcessErrors.PROCESS_NOT_FOUND);
      }
      if (hiringProcess.regulations!.find((pt) => pt.sesSignatureId)) {
        throw new NotFoundException(HiringProcessErrors.EDIT_LOADED_FILES);
      }
      const documents = await em.find(DocumentEntity, {
        where: {
          id: In(dto.documentsIds),
        },
        select: {
          id: true,
        },
      });

      const documentIds = documents.map((t) => t.id);
      const notFoundIds = dto.documentsIds.filter((id) => !documentIds.includes(id));
      if (notFoundIds.length) {
        throw new BadRequestException(
          HiringProcessErrors.DOCUMENTS_NOT_FOUND.replace('{ids}', notFoundIds.join(',')),
        );
      }

      const hiringProcessSignatures: HiringProcessRegulationEntity[] = [];
      documentIds.forEach((id) => {
        hiringProcessSignatures.push(
          em.create(HiringProcessRegulationEntity, {
            documentId: id,
            hiringProcessId: id,
          }),
        );
      });

      await em.delete(HiringProcessRegulationEntity, {
        hiringProcessId: id,
      });
      hiringProcess.regulations = hiringProcessSignatures;
      await em.save(hiringProcess);

      return await this.findById(id, em);
    });
  }

  signSes(processId: string, documentId: string, user: UserEntity) {
    return this.repo.manager.transaction(async (em) => {
      const regulation = await em.findOne(HiringProcessRegulationEntity, {
        where: { document: { id: documentId }, hiringProcessId: processId },
        relations: {
          hiringProcess: true,
          document: true,
          sesSignature: true,
        },
      });
      if (!regulation) throw new NotFoundException(`Документ не найден`);
      if (regulation.sesSignature) throw new BadRequestException(`Документ уже подписан`);

      const sesSignature = await this.sesService.signHiringProcessDocument(regulation, user, em);

      regulation.sesSignatureId = sesSignature.id;
      await em.save(regulation);

      // Проверяем, все ли ЛНА подписаны
      const allRegulations = await em.find(HiringProcessRegulationEntity, {
        where: { hiringProcessId: processId },
      });

      const allSigned = allRegulations.every((r) => r.sesSignatureId);
      if (allSigned) {
        regulation.hiringProcess!.regulationsSignedAt = new Date();
        await em.save(regulation.hiringProcess);
      }

      return await this.findById(processId, em);
    });
  }

  async attachPassportScan(spaceId: string, id: string, fileId: string) {
    const hiringProcess = await this.repo.findOne({
      where: { spaceId, id },
      relations: {
        candidate: true,
      },
    });
    if (!hiringProcess) {
      throw new NotFoundException(HiringProcessErrors.PROCESS_NOT_FOUND);
    }
    if (!hiringProcess.candidate) throw new NotFoundException();

    hiringProcess.candidate.passportScanFileId = fileId;
    await this.candidateRepo.save(hiringProcess.candidate);
    return await this.findById(id);
  }

  async deletePassportScan(spaceId: string, id: string) {
    const deletedFileId = await this.repo.manager.transaction(
      async (em): Promise<string | null> => {
        const hiringProcess = await em.findOne(HiringProcessEntity, {
          where: { spaceId, id },
          relations: {
            candidate: true,
          },
        });
        if (!hiringProcess) {
          throw new NotFoundException(HiringProcessErrors.PROCESS_NOT_FOUND);
        }
        if (!hiringProcess.candidate) throw new NotFoundException();
        if (!hiringProcess.candidate.passportScanFileId) return null;

        const fileId = hiringProcess.candidate.passportScanFileId;
        hiringProcess.candidate.passportScanFileId = null;
        await em.save(hiringProcess.candidate);
        await em.delete(FileEntity, fileId);

        return fileId;
      },
    );

    if (deletedFileId) {
      await this.filesService.deleteS3File(deletedFileId);
    }

    return await this.findById(id);
  }

  async attachNqesApplication(spaceId: string, id: string, fileId: string) {
    const hiringProcess = await this.repo.findOne({
      where: { spaceId, id },
      relations: {
        candidate: true,
      },
    });
    if (!hiringProcess) {
      throw new NotFoundException(HiringProcessErrors.PROCESS_NOT_FOUND);
    }
    if (!hiringProcess.candidate) throw new NotFoundException();

    hiringProcess.candidate.nqesApplicationFileId = fileId;

    await this.candidateRepo.save(hiringProcess.candidate);
    return await this.findById(id);
  }

  async deleteNqesApplication(spaceId: string, id: string) {
    const deletedFileId = await this.repo.manager.transaction(
      async (em): Promise<string | null> => {
        const hiringProcess = await em.findOne(HiringProcessEntity, {
          where: { spaceId, id },
          relations: {
            candidate: true,
          },
        });
        if (!hiringProcess) {
          throw new NotFoundException(HiringProcessErrors.PROCESS_NOT_FOUND);
        }
        if (!hiringProcess.candidate) throw new NotFoundException();
        if (!hiringProcess.candidate.nqesApplicationFileId) return null;

        const fileId = hiringProcess.candidate.nqesApplicationFileId;
        hiringProcess.candidate.nqesApplicationFileId = null;
        await em.save(hiringProcess.candidate);
        await em.delete(FileEntity, fileId);

        return fileId;
      },
    );

    if (deletedFileId) {
      await this.filesService.deleteS3File(deletedFileId);
    }
    return await this.findById(id);
  }

  async attachConsentPdn(spaceId: string, id: string, fileId: string) {
    const hiringProcess = await this.repo.findOne({
      where: { spaceId, id },
      relations: {
        candidate: true,
      },
    });
    if (!hiringProcess) {
      throw new NotFoundException(HiringProcessErrors.PROCESS_NOT_FOUND);
    }
    if (!hiringProcess.candidate) throw new NotFoundException();

    hiringProcess.candidate.consentPdnFileId = fileId;

    await this.candidateRepo.save(hiringProcess.candidate);
    return await this.findById(id);
  }

  async deleteConsentPdn(spaceId: string, id: string) {
    const deletedFileId = await this.repo.manager.transaction(
      async (em): Promise<string | null> => {
        const hiringProcess = await em.findOne(HiringProcessEntity, {
          where: { spaceId, id },
          relations: {
            candidate: true,
          },
        });
        if (!hiringProcess) {
          throw new NotFoundException(HiringProcessErrors.PROCESS_NOT_FOUND);
        }
        if (!hiringProcess.candidate) throw new NotFoundException();
        if (!hiringProcess.candidate.consentPdnFileId) return null;

        const fileId = hiringProcess.candidate.consentPdnFileId;
        hiringProcess.candidate.consentPdnFileId = null;
        await em.save(hiringProcess.candidate);
        await em.delete(FileEntity, fileId);

        return fileId;
      },
    );

    if (deletedFileId) {
      await this.filesService.deleteS3File(deletedFileId);
    }
    return await this.findById(id);
  }

  async completeProcess(id: string) {
    return this.repo.manager.transaction(async (em) => {
      const hiringProcess = await em.findOne(HiringProcessEntity, {
        where: { id },
        relations: {
          candidate: {
            user: true,
          },
          hiringDocuments: true,
        },
      });

      if (!hiringProcess) {
        throw new NotFoundException(HiringProcessErrors.PROCESS_NOT_FOUND);
      }

      if (hiringProcess.status === HiringProcessStatus.COMPLETED || !!hiringProcess.finishedAt) {
        throw new BadRequestException(HiringProcessErrors.ALREADY_COMPLETED);
      }

      if (hiringProcess.status === HiringProcessStatus.CANCELLED || !!hiringProcess.cancelledAt) {
        throw new BadRequestException(HiringProcessErrors.CANT_COMPLETE_CANCELLED_PROCESS);
      }

      const candidate = hiringProcess.candidate;
      if (!candidate) {
        throw new NotFoundException(HiringProcessErrors.PROCESS_NOT_FOUND);
      }

      if (!candidate.user) {
        throw new BadRequestException(HiringProcessErrors.CANDIDATE_USER_NOT_FOUND);
      }

      // Проверяем что все документы в статусе COMPLETED
      const hasIncompleteDocuments = hiringProcess.hiringDocuments?.some(
        (doc) => doc.status !== DocumentStatus.COMPLETED,
      );
      if (hasIncompleteDocuments) {
        throw new BadRequestException(HiringProcessErrors.DOCUMENTS_NOT_COMPLETED);
      }

      // Проверяем обязательные поля кандидата для создания Person
      const requiredFields: { field: keyof CandidateEntity; label: string }[] = [
        { field: 'firstName', label: 'Имя' },
        { field: 'lastName', label: 'Фамилия' },
        { field: 'passportSeries', label: 'Серия паспорта' },
        { field: 'passportNumber', label: 'Номер паспорта' },
        { field: 'inn', label: 'ИНН' },
        { field: 'snils', label: 'СНИЛС' },
      ];

      const missingFields = requiredFields.filter((f) => !candidate[f.field]).map((f) => f.label);

      if (missingFields.length > 0) {
        throw new BadRequestException(
          HiringProcessErrors.CANDIDATE_DATA_INCOMPLETE.replace(
            '{fields}',
            missingFields.join(', '),
          ),
        );
      }

      let savedPerson: PersonEntity | null = null;
      if (candidate.inn && candidate.snils) {
        savedPerson = await em.findOne(PersonEntity, {
          where: {
            externalId: Not(IsNull()),
            spaceId: hiringProcess.spaceId,
            inn: candidate.inn,
            snils: candidate.snils,
          },
        });
      }

      if (!savedPerson) {
        const person = em.create(PersonEntity, {
          spaceId: hiringProcess.spaceId,
          firstName: candidate.firstName!,
          lastName: candidate.lastName!,
          patronymic: candidate.patronymic,
          phoneNumber: candidate.phoneNumber,
          email: candidate.email,
          passportSeries: candidate.passportSeries!,
          passportNumber: candidate.passportNumber!,
          inn: candidate.inn!,
          snils: candidate.snils!,
          gender: candidate.gender,
          birthDate: candidate.birthDate,
          issuer: candidate.passportIssuer,
          issueDate: candidate.passportIssueDate,
          departmentCode: candidate.passportDepartmentCode,
          birthPlace: candidate.birthPlace,
          nqesAbonentId: candidate.nqesAbonentId,
          nqesLicenseEndDate: candidate.nqesLicenseEndDate,
          nqesApplicationFileId: candidate.nqesApplicationFileId,
          passportScanFileId: candidate.passportScanFileId,
          consentPdnFileId: candidate.consentPdnFileId,
        } as DeepPartial<PersonEntity>);

        // Создаем Person из данных кандидата
        savedPerson = await em.save(person);

        // Создаем Employee
        const employee = em.create(EmployeeEntity, {
          personId: savedPerson.id,
          organizationId: hiringProcess.organizationId,
          departmentId: hiringProcess.departmentId,
          positionId: hiringProcess.positionId,
          employmentDate: hiringProcess.startDate,
        });
        await em.save(employee);
      }

      // Связываем сертификаты и запросы УНЭП с созданным Person
      await em.update(
        NqesCertificateEntity,
        { candidateId: candidate.id },
        { personId: savedPerson.id },
      );
      await em.update(
        NqesRegisterRequestEntity,
        { candidateId: candidate.id },
        { personId: savedPerson.id },
      );

      // Связываем User с созданным Person
      await em.update(
        UserEntity,
        { id: candidate.user.id },
        { personId: savedPerson.id, hiringCandidateId: null },
      );

      // Обновляем статус процесса
      hiringProcess.status = HiringProcessStatus.COMPLETED;
      hiringProcess.finishedAt = new Date();
      await em.save(hiringProcess);

      return this.findById(id, em);
    });
  }
}

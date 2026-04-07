import {
  BadRequestException,
  forwardRef,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectEntityManager, InjectRepository } from '@nestjs/typeorm';
import dayjs from 'dayjs';
import { randomUUID } from 'node:crypto';
import { EntityManager, Repository } from 'typeorm';

import { astralPlatformEvents } from '../../astral-platform/astral.events';
import { AstralEventsService } from '../../astral-platform/astral-events.service';
import { AstralFilesService } from '../../astral-platform/astral-files.service';
import { EventMeta } from '../../astral-platform/generated/data-contracts';
import { FileEntity } from '../../files/entities/file.entity';
import { FilesService } from '../../files/files.service';
import { LegalService } from '../../legal/legal.service';
import { PdfService } from '../../pdf/pdf.service';
import { NotificationChannel } from '../../shared/lib/notification-channel';
import { getFullName } from '../../shared/lib/person';
import { isDocumentEntity, isStatementEntity } from '../../shared/lib/typeguards';
import { ApplicationsService } from '../applications/applications.service';
import { ApplicationEntity } from '../applications/entities/application.entity';
import { DocumentsService } from '../documents/documents.service';
import { DocumentEntity } from '../documents/entities/document.entity';
import { CandidateEntity } from '../hiring/process/entities/candidate.entity';
import { PersonEntity } from '../people/entities/person.entity';
import { ParticipantStageSigningType } from '../routes/entities/participant.entity';
import { RoutesService } from '../routes/routes.service';
import { StageActionType } from '../routes-templates/entities/stage-template.entity';
import { StatementEntity } from '../statements/entities/statement.entity';
import { StatementRequestEntity } from '../statements/entities/statement-request.entity';
import { StatementsService } from '../statements/statements.service';
import { UserEntity } from '../users/entities/user.entity';

import { ActivateTokenDto } from './dto/activate-token.dto';
import { VerifySignatureDto } from './dto/verify-signature.dto';
import { NqesCertificateEntity } from './entities/nqes-certificate.entity';
import {
  NqesIssueIdentificationType,
  NqesRegisterRequestEntity,
  RegisterNqesRequestCheckStatus,
} from './entities/nqes-register-request.entity';
import { NqesSignProcessEntity, NqesSignProcessStatus } from './entities/nqes-sign-process.entity';
import { NqesSignatureEntity } from './entities/nqes-signature.entity';
import { ActivateTokenEvent } from './events/activate-token.events';
import { ProlongLicenseEvent } from './events/prolong-license.event';
import { RegisterAbonentEvent } from './events/register-abonent.event';
import { RequestTokenEvent } from './events/request-token.event';
import { SendDocsEvent, SendDocsEventType } from './events/send-docs.event';
import { SignFileEvent } from './events/sign-file.event';
import { VerifySignatureEvent } from './events/verify-signature.event';
import { IssueNqesType, NqesErrors } from './nqes.constants';
import { RegisterAbonentResponsePayload } from './nqes.types';

@Injectable()
export class NqesService {
  private logger = new Logger(NqesService.name);

  constructor(
    @InjectEntityManager()
    private readonly entityManager: EntityManager,
    @InjectRepository(PersonEntity)
    private readonly peopleRepo: Repository<PersonEntity>,
    @InjectRepository(CandidateEntity)
    private readonly candidateRepo: Repository<CandidateEntity>,
    @InjectRepository(NqesCertificateEntity)
    private readonly certificatesRepo: Repository<NqesCertificateEntity>,
    @InjectRepository(NqesRegisterRequestEntity)
    private readonly issueRequestsRepo: Repository<NqesRegisterRequestEntity>,
    private readonly astralEventsService: AstralEventsService,
    private readonly astralFilesService: AstralFilesService,
    private readonly filesService: FilesService,
    private readonly legalService: LegalService,
    private readonly routesService: RoutesService,
    private readonly pdfService: PdfService,
    @Inject(forwardRef(() => DocumentsService))
    private readonly documentsService: DocumentsService,
    @Inject(forwardRef(() => ApplicationsService))
    private readonly applicationsService: ApplicationsService,
    @Inject(forwardRef(() => StatementsService))
    private readonly statementService: StatementsService,
  ) {}

  private async getRequestByEventId(eventId: string) {
    const req = await this.issueRequestsRepo.findOneBy({ eventId });
    if (!req) {
      this.logger.warn(`[getRequestByEventId] Запрос с event_id: ${eventId} не найден`);
      return null;
    }
    return req;
  }

  async findByDocumentId(documentId: string) {
    return this.entityManager.find(NqesSignatureEntity, {
      where: { documentId },
    });
  }

  async findByApplicationId(applicationId: string) {
    return this.entityManager.find(NqesSignatureEntity, {
      where: { applicationId },
    });
  }

  async getSignatures(
    document: ApplicationEntity | DocumentEntity | StatementEntity,
    em: EntityManager,
  ) {
    const whereCondition = isDocumentEntity(document)
      ? { documentId: document.id }
      : isStatementEntity(document)
        ? { statementId: document.id }
        : { applicationId: document.id };
    return em.find(NqesSignatureEntity, {
      where: whereCondition,
      relations: { person: true, hiringCandidate: true },
      order: { signedAt: 'ASC' },
    });
  }

  async issueRequest(
    spaceId: string,
    personId: string,
    issueType: IssueNqesType,
    manualCheck?: boolean,
    eventId?: string,
  ) {
    const person = await this.peopleRepo.findOneBy({ spaceId, id: personId });
    if (!person) {
      throw new BadRequestException(NqesErrors.PERSON_NOT_FOUND);
    }

    if (eventId) {
      const prevRequest = await this.issueRequestsRepo.findOne({
        where: {
          eventId,
        },
      });

      if (prevRequest) {
        const hasErrors = prevRequest.checkErrors || prevRequest.clientError;

        if (hasErrors) {
          await this.issueRequestsRepo.delete({ eventId });
        } else {
          throw new BadRequestException(NqesErrors.ISSUE_REQUEST_ALREADY_EXISTS);
        }
      }
    }

    if (!person.nqesApplicationFileId) {
      throw new BadRequestException(NqesErrors.NQES_APPLICATION_NOT_ATTACHED_PERSON);
    }

    if (!person.passportScanFileId) {
      throw new BadRequestException(NqesErrors.PASSPORT_SCAN_NOT_ATTACHED_PERSON);
    }

    if (!person.consentPdnFileId) {
      throw new BadRequestException(NqesErrors.CONSENT_PDN_NOT_ATTACHED_PERSON);
    }

    const passportScanAstralFile = await this.astralFilesService.postFileFromS3(
      person.passportScanFileId,
    );
    if ('code' in passportScanAstralFile.data) {
      throw new InternalServerErrorException(NqesErrors.PASSPORT_SCAN_UPLOAD_ERROR);
    }
    const passportScanFileId = passportScanAstralFile.data.files[0].id;

    const nqesApplicationAstralFile = await this.astralFilesService.postFileFromS3(
      person.nqesApplicationFileId,
    );
    if ('code' in nqesApplicationAstralFile.data) {
      throw new InternalServerErrorException(NqesErrors.NQES_APPLICATION_UPLOAD_ERROR);
    }
    const issueApplicationFileId = nqesApplicationAstralFile.data.files[0].id;

    const consentPdnAstralFile = await this.astralFilesService.postFileFromS3(
      person.consentPdnFileId,
    );
    if ('code' in consentPdnAstralFile.data) {
      throw new InternalServerErrorException(NqesErrors.CONSENT_PDN_UPLOAD_ERROR);
    }
    const consentPdnFileId = consentPdnAstralFile.data.files[0].id;

    const result = await this.astralEventsService.publishEvent(
      new RegisterAbonentEvent({
        person,
        issueType: NqesIssueIdentificationType[issueType],
        passportScanFileId,
        issueApplicationFileId,
        consentPdnFileId,
        manualCheck,
      }),
    );
    if (!result) {
      this.logger.error(NqesErrors.PUBLISH_REGISTER_EVENT_FAILED);
      throw new BadRequestException(NqesErrors.PUBLISH_REGISTER_EVENT_FAILED);
    }

    return await this.issueRequestsRepo.save(
      this.issueRequestsRepo.create({
        eventId: result.id,
        personId,
        spaceId,
        completed: false,
        identificationType: NqesIssueIdentificationType[issueType],
        createdAt: result.created,
      }),
    );
  }

  async issueCandidateRequest(
    spaceId: string,
    candidateId: string,
    issueType: IssueNqesType,
    manualCheck?: boolean,
    eventId?: string,
  ) {
    const candidate = await this.candidateRepo.findOneBy({ spaceId, id: candidateId });
    if (!candidate) {
      throw new BadRequestException(NqesErrors.CANDIDATE_NOT_FOUND);
    }

    if (eventId) {
      const prevRequest = await this.issueRequestsRepo.findOne({
        where: {
          eventId,
        },
      });

      if (prevRequest) {
        const hasErrors = prevRequest.checkErrors || prevRequest.clientError;

        if (hasErrors) {
          await this.issueRequestsRepo.delete({ eventId });
        } else {
          throw new BadRequestException(NqesErrors.ISSUE_REQUEST_ALREADY_EXISTS);
        }
      }
    }

    if (!candidate.nqesApplicationFileId) {
      throw new BadRequestException(NqesErrors.NQES_APPLICATION_NOT_ATTACHED_CANDIDATE);
    }

    if (!candidate.passportScanFileId) {
      throw new BadRequestException(NqesErrors.PASSPORT_SCAN_NOT_ATTACHED_CANDIDATE);
    }

    if (!candidate.consentPdnFileId) {
      throw new BadRequestException(NqesErrors.CONSENT_PDN_NOT_ATTACHED_CANDIDATE);
    }

    const passportScanAstralFile = await this.astralFilesService.postFileFromS3(
      candidate.passportScanFileId,
    );
    if ('code' in passportScanAstralFile.data) {
      throw new InternalServerErrorException(NqesErrors.PASSPORT_SCAN_UPLOAD_ERROR);
    }
    const passportScanFileId = passportScanAstralFile.data.files[0].id;

    const nqesApplicationAstralFile = await this.astralFilesService.postFileFromS3(
      candidate.nqesApplicationFileId,
    );
    if ('code' in nqesApplicationAstralFile.data) {
      throw new InternalServerErrorException(NqesErrors.NQES_APPLICATION_UPLOAD_ERROR);
    }
    const issueApplicationFileId = nqesApplicationAstralFile.data.files[0].id;

    const consentPdnAstralFile = await this.astralFilesService.postFileFromS3(
      candidate.consentPdnFileId,
    );
    if ('code' in consentPdnAstralFile.data) {
      throw new InternalServerErrorException(NqesErrors.CONSENT_PDN_UPLOAD_ERROR);
    }
    const consentPdnFileId = consentPdnAstralFile.data.files[0].id;

    if (!candidate.firstName || !candidate.lastName) {
      throw new InternalServerErrorException(NqesErrors.CANDIDATE_NAME_MISSING);
    }
    if (!candidate.passportIssuer) {
      throw new InternalServerErrorException(NqesErrors.CANDIDATE_PASSPORT_ISSUER_MISSING);
    }
    if (!candidate.snils) {
      throw new InternalServerErrorException(NqesErrors.CANDIDATE_SNILS_MISSING);
    }
    if (!candidate.passportIssueDate) {
      throw new InternalServerErrorException(NqesErrors.CANDIDATE_PASSPORT_ISSUE_DATE_MISSING);
    }
    if (!candidate.birthDate) {
      throw new InternalServerErrorException(NqesErrors.CANDIDATE_BIRTH_DATE_MISSING);
    }
    if (!candidate.passportDepartmentCode) {
      throw new InternalServerErrorException(NqesErrors.CANDIDATE_DEPARTMENT_CODE_MISSING);
    }
    if (!candidate.passportSeries) {
      throw new InternalServerErrorException(NqesErrors.CANDIDATE_PASSPORT_SERIES_MISSING);
    }
    if (!candidate.passportNumber) {
      throw new InternalServerErrorException(NqesErrors.CANDIDATE_PASSPORT_NUMBER_MISSING);
    }
    if (!candidate.inn) {
      throw new InternalServerErrorException(NqesErrors.CANDIDATE_INN_MISSING);
    }
    if (!candidate.birthPlace) {
      throw new InternalServerErrorException(NqesErrors.CANDIDATE_BIRTH_PLACE_MISSING);
    }

    const result = await this.astralEventsService.publishEvent(
      new RegisterAbonentEvent({
        person: {
          gender: candidate.gender,
          snils: candidate.snils,
          issueDate: candidate.passportIssueDate,
          issuer: candidate.passportIssuer,
          birthDate: candidate.birthDate,
          departmentCode: candidate.passportDepartmentCode,
          passportSeries: candidate.passportSeries,
          passportNumber: candidate.passportNumber,
          lastName: candidate.lastName,
          firstName: candidate.firstName,
          patronymic: candidate.patronymic,
          phoneNumber: candidate.phoneNumber,
          email: candidate.email,
          inn: candidate.inn,
          birthPlace: candidate.birthPlace,
        },
        issueType: NqesIssueIdentificationType[issueType],
        passportScanFileId,
        issueApplicationFileId,
        consentPdnFileId,
        manualCheck,
      }),
    );
    if (!result) {
      this.logger.error(NqesErrors.PUBLISH_REGISTER_EVENT_FAILED);
      throw new BadRequestException(NqesErrors.PUBLISH_REGISTER_EVENT_FAILED);
    }

    return await this.issueRequestsRepo.save(
      this.issueRequestsRepo.create({
        eventId: result.id,
        candidateId,
        spaceId,
        completed: false,
        identificationType: NqesIssueIdentificationType[issueType],
        createdAt: result.created,
      }),
    );
  }

  async cancelIssueRequest(eventId: string, _: UserEntity) {
    const prevRequest = await this.issueRequestsRepo.findOne({
      where: {
        eventId,
      },
    });
    if (!prevRequest) {
      throw new NotFoundException();
    }

    // const hasErrors = prevRequest.checkErrors || prevRequest.clientError;
    // const hasPermissions = user.role === UserRole.ADMIN || user.role === UserRole.HR;

    // if (hasErrors && hasPermissions) {
    //   await this.issueRequestsRepo.delete({ eventId });
    // } else {
    //   throw new BadRequestException('Нельзя отменить процесс');
    // }

    // для отмены сотрудником в процессе трудоустройства удалены проверки
    await this.issueRequestsRepo.delete({ eventId });
  }

  async setIssueRequestCheckStatus(
    eventId: string,
    status: RegisterNqesRequestCheckStatus,
    errors?: string | null,
  ) {
    const req = await this.getRequestByEventId(eventId);
    if (!req) return false;

    req.checkStatus = status;
    req.checkErrors = errors ?? req.checkErrors;
    await this.issueRequestsRepo.save(req);
    return true;
  }

  async completeIssueRequest(eventId: string) {
    return await this.entityManager.transaction(async (em) => {
      const req = await em.findOne(NqesRegisterRequestEntity, {
        where: {
          eventId,
        },
        relations: {
          certificates: true,
        },
      });
      if (!req) {
        this.logger.warn(`[completeIssueRequest] Запрос с event_id: ${eventId} не найден`);
        return false;
      }

      req.completed = true;
      await em.save(req);

      if (!req.certificates) {
        this.logger.error(NqesErrors.CERTIFICATES_LOAD_FAILED);
        throw new InternalServerErrorException(NqesErrors.CERTIFICATES_LOAD_FAILED);
      }

      for (const cert of req.certificates) {
        if (cert.sendPrintFormRequired) {
          cert.sendPrintFormRequired = false;
          await em.save(cert);
        }
      }

      return true;
    });
  }

  async saveAbonentCerts(requestEventId: string, payload: RegisterAbonentResponsePayload) {
    await this.entityManager.transaction(async (em) => {
      const request = await em.findOne(NqesRegisterRequestEntity, {
        where: { eventId: requestEventId },
        relations: {
          person: true,
          candidate: true,
        },
      });
      if (!request) {
        this.logger.error(NqesErrors.REGISTER_REQUEST_NOT_FOUND);
        throw new InternalServerErrorException(NqesErrors.REGISTER_REQUEST_NOT_FOUND);
      }

      if (!payload['ИдАбонента']) {
        throw new InternalServerErrorException(NqesErrors.ABONENT_ID_KEY_MISSING);
      }

      if (!request.person && !request.candidate) {
        throw new InternalServerErrorException(NqesErrors.PERSON_LOAD_FAILED);
      }

      request.createdAbonentId = payload['ИдАбонента'];
      await em.save(request);

      if (request.person) {
        request.person.nqesAbonentId = payload['ИдАбонента'];
        request.person.nqesLicenseEndDate = payload['ДатаОкончанияЛицензии'];
        await em.save(request.person);
      }
      if (request.candidate) {
        request.candidate.nqesAbonentId = payload['ИдАбонента'];
        request.candidate.nqesLicenseEndDate = payload['ДатаОкончанияЛицензии'];
        await em.save(request.candidate);
      }

      if (!payload['ВладельцыЭП']) {
        throw new InternalServerErrorException(NqesErrors.EP_HOLDERS_KEY_MISSING);
      }

      const holderIds = Object.keys(payload['ВладельцыЭП']);
      if (holderIds.length === 0) {
        throw new InternalServerErrorException(NqesErrors.EP_HOLDERS_EMPTY);
      }

      const holderId = holderIds[0];
      const holder = payload['ВладельцыЭП'][holderId];
      const certData = holder['Сертификат'];

      // Сохраняем файл сертификата у себя
      const certFileBuffer = await this.astralFilesService.getFileById(certData['Файл'] as string);
      const fullName = `${holder['ФИО']['Фамилия']}_${holder['ФИО']['Имя']}_${holder['ФИО']['Отчество']}`;
      const savedCertFile = await this.filesService.uploadFileAsBuffer(
        certFileBuffer,
        `${fullName}_сертификат_УНЭП.pdf`,
        'application/pdf',
        em,
      );

      // Сохраняем файл печатной формы сертификата у себя
      const certPrintFormFileBuffer = await this.astralFilesService.getFileById(
        certData['ФайлПечатнойФормы'] as string,
      );
      const savedCertPrintFormFile = await this.filesService.uploadFileAsBuffer(
        certPrintFormFileBuffer,
        `${fullName}_сертификат_УНЭП_печатная_форма.pdf`,
        'application/pdf',
        em,
      );

      const cert = em.create(NqesCertificateEntity, {
        id: certData['ИдСертификата'],
        personId: request.personId,
        candidateId: request.candidateId,
        spaceId: request.spaceId,
        holderId,
        holderFirstName: holder['ФИО']['Имя'],
        holderLastName: holder['ФИО']['Фамилия'],
        holderPatronymic: holder['ФИО']['Отчество'],
        thumbprint: certData['Отпечаток'],
        validFrom: certData['ДатаНачала'],
        validTo: certData['ДатаОкончания'],
        subjectKeyId: certData['ИдКлючаСубъекта'],
        fileId: savedCertFile.id,
        printFormFileId: savedCertPrintFormFile.id,
        sendPrintFormRequired: holder['ТребуетсяОтправкаПечатнойФормы'],
        issueRequestEventId: request.eventId,
      });

      return await em.save(cert);
    });

    return true;
  }

  async setEpguIdentificationPassedAt(eventId: string) {
    const req = await this.getRequestByEventId(eventId);
    if (!req) return false;

    req.epguIdentificationStartedAt = new Date();
    await this.issueRequestsRepo.save(req);
    return true;
  }

  async setIssueRequestError(eventId: string, errorCode: string, clientErrorDetail: string) {
    try {
      const request = await this.getRequestByEventId(eventId);
      if (!request) return false;

      if (!request.checkStatus) {
        request.checkStatus = RegisterNqesRequestCheckStatus.FAILURE;
      }

      request.clientError = errorCode;
      request.clientErrorDetail = clientErrorDetail;

      await this.issueRequestsRepo.save(request);
      return true;
    } catch (error) {
      this.logger.warn(`Не удалось записать ошибку для события ${eventId}`);
      return false;
    }
  }

  async getCertificateById(spaceId: string, certificateId: string) {
    const cert = await this.certificatesRepo.findOneBy({
      id: certificateId,
      spaceId,
    });
    if (!cert) throw new NotFoundException(NqesErrors.CERTIFICATE_NOT_FOUND);

    return cert;
  }

  async getCertificatePrintForm(spaceId: string, certificateId: string) {
    const cert = await this.getCertificateById(spaceId, certificateId);
    return await this.astralFilesService.getFileById(cert.printFormFileId);
  }

  async checkCertificateExists(certificateId: string) {
    return this.certificatesRepo.existsBy({ id: certificateId });
  }

  async attachSignedPrintForm(spaceId: string, certificateId: string, fileId: string) {
    await this.entityManager.transaction(async (em) => {
      const cert = await em.findOneBy(NqesCertificateEntity, {
        spaceId,
        id: certificateId,
      });
      if (!cert) throw new NotFoundException(NqesErrors.CERTIFICATE_NOT_FOUND);

      const dbFile = await em.findOneBy(FileEntity, { id: fileId });
      if (!dbFile) throw new NotFoundException(NqesErrors.FILE_NOT_FOUND);

      const response = await this.astralFilesService.postFileFromS3(dbFile.id);
      if ('code' in response.data) {
        throw new BadRequestException(response.data);
      }
      const responseFileId = response.data.files[0].id;

      const event = new SendDocsEvent(
        SendDocsEventType.CERTIFICATE_PRINT_FORM,
        cert,
        responseFileId,
      );

      await this.astralEventsService.publishEvent(event);

      cert.signedPrintFormFileId = dbFile.id;

      await em.save(cert);
    });
  }

  async activateToken(
    spaceId: string,
    processId: string,
    dto: ActivateTokenDto,
    em?: EntityManager,
  ) {
    const process = await this.entityManager.findOneBy(NqesSignProcessEntity, {
      spaceId,
      id: processId,
    });
    if (!process) {
      throw new NotFoundException(NqesErrors.SIGN_PROCESS_NOT_FOUND);
    }

    if (!process.token || !process.getTokenResponseId) {
      throw new BadRequestException(NqesErrors.TOKEN_NOT_RECEIVED);
    }

    const activateTokenEvent = await this.astralEventsService.publishEvent(
      new ActivateTokenEvent({
        token: process.token,
        getTokenResponseEventId: process.getTokenResponseId,
        code: dto.code,
      }),
    );
    if (!activateTokenEvent || !activateTokenEvent.id) {
      throw new InternalServerErrorException(NqesErrors.TOKEN_ACTIVATION_ERROR);
    }

    process.activateTokenRequestId = activateTokenEvent.id;
    process.status = NqesSignProcessStatus.ACTIVATING_TOKEN;
    if (dto.isApplication) {
      process.applicationId = dto.documentId;
    } else {
      if (dto.isStatement) process.statementId = dto.documentId;
      else process.documentId = dto.documentId;
    }

    if (em) return await em.save(process);
    return await this.entityManager.save(process);
  }

  async verify({ signature, document }: VerifySignatureDto) {
    const signatureFileResponse = await this.astralFilesService.postFileBuffer(
      signature.buffer,
      signature.originalName,
    );
    if (!('files' in signatureFileResponse.data)) {
      throw new BadRequestException({
        code: signatureFileResponse.data.code,
        message: signatureFileResponse.data.title,
        detail: signatureFileResponse.data.detail,
      });
    }

    const documentFileResponse = await this.astralFilesService.postFileBuffer(
      document.buffer,
      document.originalName,
    );
    if (!('files' in documentFileResponse.data)) {
      throw new BadRequestException({
        code: documentFileResponse.data.code,
        message: documentFileResponse.data.title,
        detail: documentFileResponse.data.detail,
      });
    }

    const requestEvent = await this.astralEventsService.publishEvent(
      new VerifySignatureEvent({
        signatureFileId: signatureFileResponse.data.files[0].id,
        documentFileId: documentFileResponse.data.files[0].id,
      }),
    );
    if (!requestEvent || !requestEvent.id) {
      throw new InternalServerErrorException(NqesErrors.VERIFY_SIGNATURE_EVENT_FAILED);
    }

    const resultEvent = await this.astralEventsService.waitFor(
      astralPlatformEvents.usig.verify.response,
      requestEvent.id,
    );

    return {
      correct: resultEvent.data['ПодписьКорректна'],
      comment: resultEvent.data['Комментарий'] || null,
    };
  }

  async prolongLicense(spaceId: string, personId: string) {
    const person = await this.peopleRepo.findOneBy({
      spaceId,
      id: personId,
    });
    if (!person) {
      throw new NotFoundException();
    }

    if (!person.nqesAbonentId || !person.nqesLicenseEndDate) {
      throw new BadRequestException(NqesErrors.ABONENT_NOT_LINKED);
    }

    const licenseValidTo = dayjs(person.nqesLicenseEndDate);
    const licenseAllowedToProlongFrom = licenseValidTo.subtract(30, 'days');
    const now = dayjs();

    if (now.isBefore(licenseAllowedToProlongFrom) || now.isAfter(licenseValidTo)) {
      throw new BadRequestException(NqesErrors.LICENSE_PROLONG_TOO_EARLY);
    }

    const requestEvent = await this.astralEventsService.publishEvent(
      new ProlongLicenseEvent(person.nqesAbonentId),
    );
    if (!requestEvent || !requestEvent.id) {
      throw new InternalServerErrorException(NqesErrors.PROLONG_LICENSE_EVENT_FAILED);
    }

    await this.astralEventsService.waitFor(astralPlatformEvents.usig.reg.response, requestEvent.id);
  }

  async requestTokenAndStartSignProcess(spaceId: string, certificateId: string) {
    const cert = await this.certificatesRepo.findOneBy({ spaceId, id: certificateId });
    if (!cert) {
      throw new BadRequestException(NqesErrors.CERTIFICATE_NOT_EXISTS);
    }

    const requestTokenEvent = await this.astralEventsService.publishEvent(
      new RequestTokenEvent({
        certificateId,
        lifetime: 20,
        maxOperations: 1,
        notificationChannel: NotificationChannel.SMS,
      }),
    );
    if (!requestTokenEvent || !requestTokenEvent.id) {
      throw new InternalServerErrorException(NqesErrors.REQUEST_TOKEN_EVENT_FAILED);
    }

    return await this.entityManager.save(
      this.entityManager.create(NqesSignProcessEntity, {
        spaceId,
        certificateId,
        getTokenRequestId: requestTokenEvent.id,
        status: NqesSignProcessStatus.REQUESTING_TOKEN,
      }),
    );
  }

  async setSignProcessToken(event: EventMeta) {
    if (!event.parent || !event.data['ИдСертификата']) return false;

    const process = await this.entityManager.findOneBy(NqesSignProcessEntity, {
      certificateId: event.data['ИдСертификата'],
      getTokenRequestId: event.parent,
    });

    if (!process) return false;

    process.token = event.data['Токен'];
    process.getTokenResponseId = event.id;
    process.status = NqesSignProcessStatus.TOKEN_RECEIVED;

    await this.entityManager.save(process);

    return true;
  }

  async getFileIdToSign(process: NqesSignProcessEntity | NqesSignatureEntity) {
    const documentId = process.documentId ?? process.applicationId ?? process.statementId;
    const isApplication = !!process.applicationId;
    const isStatement = !!process.statementId;
    if (!documentId) return false;

    const document = await this.entityManager.findOne<
      ApplicationEntity | DocumentEntity | StatementEntity
    >(isApplication ? ApplicationEntity : isStatement ? StatementEntity : DocumentEntity, {
      where: { id: documentId },
      relations: isStatement ? { request: true } : {},
    });
    if (!document) return false;

    const fileIdToSign = isApplication
      ? (document as ApplicationEntity).fileId
      : isStatement
        ? (document as StatementEntity).request.fileId
        : (document as DocumentEntity).originalFileId;
    return fileIdToSign;
  }

  async handleTokenActivationError(event: EventMeta) {
    if (!event.parent) {
      return false;
    }

    const process = await this.entityManager.findOneBy(NqesSignProcessEntity, {
      activateTokenRequestId: event.parent,
    });
    if (!process) {
      return false;
    }

    process.error = event.data.title;
    process.status = NqesSignProcessStatus.ACTIVATING_TOKEN_ERROR;

    await this.entityManager.save(process);

    return true;
  }

  async requestFileSigning(event: EventMeta) {
    if (!event.parent || !event.data['Токен']) return false;

    let process = await this.entityManager.findOneBy(NqesSignProcessEntity, {
      token: event.data['Токен'],
      activateTokenRequestId: event.parent,
    });

    if (!process || !process.certificateId || !process.token) {
      return false;
    }

    process.activateTokenResponseId = event.parent;
    process.status = NqesSignProcessStatus.SIGNING_FILE;

    process = await this.entityManager.save(process);

    const fileIdToSign = await this.getFileIdToSign(process);
    if (!fileIdToSign) return false;

    const response = await this.astralFilesService.postFileFromS3(fileIdToSign);
    const astralFileId = 'files' in response.data ? response.data?.files?.[0]?.id : null;
    if (!astralFileId) {
      process.status = NqesSignProcessStatus.SIGN_FILE_ERROR;
      process.error = NqesErrors.FILE_UPLOAD_TO_SIGN_ERROR;
      await this.entityManager.save(process);
      throw new InternalServerErrorException(NqesErrors.FILE_UPLOAD_TO_SIGN_ERROR);
    }

    const signFileEvent = await this.astralEventsService.publishEvent(
      new SignFileEvent(process.token!, astralFileId),
    );
    if (!signFileEvent || !signFileEvent.id) {
      process.status = NqesSignProcessStatus.SIGN_FILE_ERROR;
      process.error = NqesErrors.SIGN_FILE_EVENT_FAILED;
      await this.entityManager.save(process);
      throw new InternalServerErrorException(NqesErrors.SIGN_FILE_EVENT_FAILED);
    }

    process.signingFileId = fileIdToSign;
    process.signFileRequestId = signFileEvent.id;

    await this.entityManager.save(process);
    return true;
  }

  async handleSignFileResponse(event: EventMeta) {
    if (!event.parent || !event.data['ФайлПодписи']) {
      this.logger.warn(`[handleSignFileResponse]: некорректное событие, eventId: ${event.id}`);
      return false;
    }

    const process = await this.entityManager.findOneBy(NqesSignProcessEntity, {
      signFileRequestId: event.parent,
    });
    if (!process || !process.certificateId || !process.signingFileId) {
      this.logger.warn(`[handleSignFileResponse]: не найден процесс, eventId: ${event.id}`);
      return false;
    }

    const certificate = await this.entityManager.findOne(NqesCertificateEntity, {
      where: {
        id: process.certificateId,
      },
      relations: {
        person: {
          employees: {
            position: true,
          },
          user: true,
        },
        candidate: {
          user: true,
        },
      },
    });
    if (!certificate || (!certificate.person?.user && !certificate.candidate?.user)) {
      this.logger.warn(`[handleSignFileResponse]: не найден сертификат, eventId: ${event.id}`);
      return false;
    }

    return await this.entityManager.transaction(async (em) => {
      const person = certificate.person || certificate.candidate;
      if (!person) throw new BadRequestException();
      const isPersonCandidate = person instanceof CandidateEntity;

      const signatureToSave = em.create(NqesSignatureEntity, {
        id: randomUUID() as string,
        userId: person.user!.id,
        personId: certificate.personId,
        hiringCandidateId: certificate.candidateId,
        thumbprint: certificate.thumbprint,
        documentId: process.documentId,
        applicationId: process.applicationId,
        statementId: process.statementId,
        validFrom: certificate.validFrom,
        validTo: certificate.validTo,
        signedFileId: process.signingFileId!,
      });

      const positionName = isPersonCandidate
        ? ''
        : person?.employees?.[0]?.position
          ? person.employees[0].position.name.replaceAll(' ', '_')
          : '';
      const personName = getFullName(
        {
          firstName: person.firstName!,
          lastName: person.lastName!,
          patronymic: person.patronymic,
        },
        true,
      ).replaceAll(' ', '_');

      const signatureFileName = positionName + '_' + personName + '_' + signatureToSave.id + '.p7s';

      const signatureAstralFileId = event.data['ФайлПодписи'] as string;
      const signatureAstralFileBuffer =
        await this.astralFilesService.getFileById(signatureAstralFileId);

      const astralFileMeta = await this.astralFilesService.getFileMeta(signatureAstralFileId);
      const signatureFile = await this.filesService.uploadFileAsBuffer(
        signatureAstralFileBuffer,
        signatureFileName,
        astralFileMeta.file.mime,
        em,
      );

      signatureToSave.signatureFileId = signatureFile.id;
      // @ts-expect-error
      signatureToSave.signedAt = astralFileMeta.file.created;

      const documentId = process.documentId ?? process.applicationId ?? process.statementId;
      if (!documentId) return false;
      const isApplication = !!process.applicationId;

      const document = isApplication
        ? await this.applicationsService.findById(process.spaceId, documentId, em)
        : process.statementId
          ? await this.statementService.findById(process.spaceId, documentId, em)
          : await this.documentsService.findById(process.spaceId, documentId, em);

      await em.save(signatureToSave);
      if (isStatementEntity(document)) {
        const statementRequest = document.request;
        if (statementRequest) {
          await this.legalService.generateWredcDataXMLAndSave(document, em, statementRequest);
        }
      } else await this.legalService.generateWredcDataXMLAndSave(document, em);
      if (!isStatementEntity(document)) {
        await this.routesService.handleCurrentStage(
          document,
          person.user!.id,
          StageActionType.SIGNING,
          em,
          ParticipantStageSigningType.CLOUD_NQES,
        );
      }

      const signatures = isApplication
        ? await this.applicationsService.getSignatures(document as ApplicationEntity, em)
        : isStatementEntity(document)
          ? await this.statementService.getSignatures(document, em)
          : await this.documentsService.getSignatures(document as DocumentEntity, em);

      const printFileId: string = isStatementEntity(document)
        ? document.request?.printFormFileId || ''
        : document.printFormFileId;
      const newPrintFileId = await this.pdfService.updateSignaturesPage(document, signatures);

      if (newPrintFileId !== printFileId) {
        if (isStatementEntity(document)) {
          em.update(StatementRequestEntity, document.requestId, {
            printFormFileId: newPrintFileId,
          });
        } else
          await em.update(isApplication ? ApplicationEntity : DocumentEntity, document.id, {
            printFormFileId: newPrintFileId,
          });
      }

      process.status = NqesSignProcessStatus.COMPLETED;
      process.signFileResponseId = event.parent!;

      await em.save(process);

      return true;
    });
  }

  async getSignProcessInfo(spaceId: string, id: string) {
    const process = await this.entityManager.findOneBy(NqesSignProcessEntity, {
      spaceId,
      id,
    });

    if (!process) {
      throw new NotFoundException(NqesErrors.SIGN_PROCESS_NOT_FOUND);
    }

    return process;
  }

  async handleSendDocsResponse(event: EventMeta) {
    if (!event.parent) {
      this.logger.warn(
        `Не удалось обработать событие ${event.code}, id: ${event.id}. Не указан parent.`,
      );
      return false;
    }

    // TODO: добавить обработку доп требований по досылу документов
    // сейчас не нужно, т. к. отправляем все доки сразу
    // Так же нужно сохранять id события на досыл документов, т. к. по нему приходит ответ

    return true;
  }
}

import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { AstralEventsService } from '../../astral-platform/astral-events.service';
import { FileEntity } from '../../files/entities/file.entity';
import { FilesService } from '../../files/files.service';

import { CreatePersonDto } from './dto/create-person.dto';
import { UpdatePersonDto } from './dto/update-person.dto';
import { PersonEntity } from './entities/person.entity';
import { UpdatePersonEventDto } from './events/update-person.event';

@Injectable()
export class PeopleService {
  private readonly logger = new Logger(PeopleService.name);

  constructor(
    @InjectRepository(PersonEntity) private repo: Repository<PersonEntity>,
    private readonly filesService: FilesService,
    private readonly astralEventsService: AstralEventsService,
  ) {}

  create(spaceId: string, dto: CreatePersonDto, em: EntityManager) {
    const person = em.create(PersonEntity, {
      firstName: dto.firstName,
      lastName: dto.lastName,
      patronymic: dto.patronymic,
      phoneNumber: dto.phoneNumber,
      email: dto.email,
      passportSeries: dto.passportSeries,
      passportNumber: dto.passportNumber,
      inn: dto.inn,
      snils: dto.snils,
      birthDate: dto.birthDate,
      issueDate: dto.issueDate,
      issuer: dto.issuer,
      birthPlace: dto.birthPlace,
      departmentCode: dto.departmentCode,
      spaceId,
    });

    return em.save(person);
  }

  async findByInvitationId(invitationId: string) {
    const person = await this.repo.findOne({
      where: {
        invitations: { id: invitationId },
      },
      relations: {
        user: true,
      },
    });

    if (!person) throw new NotFoundException();

    return person;
  }

  async attachPassportScan(spaceId: string, id: string, fileId: string) {
    const person = await this.repo.findOneBy({ spaceId, id });
    if (!person) throw new NotFoundException();

    person.passportScanFileId = fileId;
    return await this.repo.save(person);
  }

  async deletePassportScan(spaceId: string, id: string) {
    const deletedFileId = await this.repo.manager.transaction(
      async (em): Promise<string | null> => {
        const person = await em.findOneBy(PersonEntity, { spaceId, id });
        if (!person) throw new NotFoundException();
        if (!person.passportScanFileId) return null;

        const fileId = person.passportScanFileId;
        person.passportScanFileId = null;
        await em.save(person);
        await em.delete(FileEntity, fileId);

        return fileId;
      },
    );

    if (deletedFileId) {
      await this.filesService.deleteS3File(deletedFileId);
    }
  }

  async attachNqesApplication(spaceId: string, id: string, fileId: string) {
    const person = await this.repo.findOneBy({ spaceId, id });
    if (!person) throw new NotFoundException();

    person.nqesApplicationFileId = fileId;

    return await this.repo.save(person);
  }

  async deleteNqesApplication(spaceId: string, id: string) {
    const deletedFileId = await this.repo.manager.transaction(
      async (em): Promise<string | null> => {
        const person = await em.findOneBy(PersonEntity, { spaceId, id });
        if (!person) throw new NotFoundException();
        if (!person.nqesApplicationFileId) return null;

        const fileId = person.nqesApplicationFileId;
        person.nqesApplicationFileId = null;
        await em.save(person);
        await em.delete(FileEntity, fileId);

        return fileId;
      },
    );

    if (deletedFileId) {
      await this.filesService.deleteS3File(deletedFileId);
    }
  }

  async attachConsentPdn(spaceId: string, id: string, fileId: string) {
    const person = await this.repo.findOneBy({ spaceId, id });
    if (!person) throw new NotFoundException();

    person.consentPdnFileId = fileId;

    return await this.repo.save(person);
  }

  async deleteConsentPdn(spaceId: string, id: string) {
    const deletedFileId = await this.repo.manager.transaction(
      async (em): Promise<string | null> => {
        const person = await em.findOneBy(PersonEntity, { spaceId, id });
        if (!person) throw new NotFoundException();
        if (!person.consentPdnFileId) return null;

        const fileId = person.consentPdnFileId;
        person.consentPdnFileId = null;
        await em.save(person);
        await em.delete(FileEntity, fileId);

        return fileId;
      },
    );

    if (deletedFileId) {
      await this.filesService.deleteS3File(deletedFileId);
    }
  }

  async update(spaceId: string, id: string, dto: UpdatePersonDto) {
    let isPhoneChanged = false;
    let isEmailChanged = false;

    const savedPerson = await this.repo.manager.transaction(async (em) => {
      const person = await em.findOne(PersonEntity, {
        where: { spaceId, id },
        relations: {
          nqesCertificates: true,
        },
      });
      if (!person) throw new NotFoundException();

      if (dto.phoneNumber && person.phoneNumber !== dto.phoneNumber) {
        isPhoneChanged = true;
      }

      if (dto.email && person.email !== dto.email) {
        isEmailChanged = true;
      }

      return await em.save(em.merge(PersonEntity, person, dto));
    });

    const needToSendEvent =
      savedPerson.nqesAbonentId &&
      (isEmailChanged || isPhoneChanged) &&
      savedPerson.nqesCertificates?.length;

    if (needToSendEvent) {
      const holderId = savedPerson.nqesCertificates![0].holderId;

      const requestEvent = await this.astralEventsService.publishEvent(
        new UpdatePersonEventDto({
          abonentId: savedPerson.nqesAbonentId!,
          holderId,
          phoneNumber:
            isPhoneChanged && savedPerson.phoneNumber ? savedPerson.phoneNumber : undefined,
          email: isEmailChanged && savedPerson.email ? savedPerson.email : undefined,
        }),
      );

      if (!requestEvent || !requestEvent.id) {
        this.logger.error('Не удалось отправить событие редактирования абонента');
      }
    }

    return savedPerson;
  }

  async findById(spaceId: string, id: string) {
    const person = await this.repo.findOne({
      where: {
        id,
        spaceId,
      },
      relations: {
        user: true,
        employees: {
          organization: true,
          department: true,
          position: true,
        },
        invitations: true,
        nqesRegisterRequests: true,
        nqesCertificates: true,
      },
      order: {
        invitations: {
          sendAt: 'asc',
        },
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        patronymic: true,
        inn: true,
        snils: true,
        passportSeries: true,
        passportNumber: true,
        gender: true,
        phoneNumber: true,
        email: true,
        birthDate: true,
        issueDate: true,
        issuer: true,
        birthPlace: true,
        departmentCode: true,
        passportScanFileId: true,
        nqesApplicationFileId: true,
        consentPdnFileId: true,
        user: {
          id: true,
          role: true,
          createdAt: true,
          permissions: {},
        },
        invitations: {
          id: true,
          sendAt: true,
          type: true,
        },
        nqesRegisterRequests: {
          eventId: true,
          checkStatus: true,
          completed: true,
          checkErrors: true,
          identificationType: true,
          epguIdentificationStartedAt: true,
          clientError: true,
          clientErrorDetail: true,
        },
        nqesCertificates: {
          id: true,
          validFrom: true,
          validTo: true,
          sendPrintFormRequired: true,
          printFormFileId: true,
        },
        employees: {
          id: true,
          dismissedDate: true,
          organization: {
            id: true,
            shortName: true,
            integrationId: true,
            name: true,
          },
          department: {
            id: true,
            name: true,
          },
          position: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!person) {
      throw new NotFoundException();
    }

    return person;
  }
}

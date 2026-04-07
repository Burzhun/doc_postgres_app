import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { EntityManager } from 'typeorm';

import { AstralEventsService } from '../../astral-platform/astral-events.service';
import { FilesService } from '../../files/files.service';
import { makeEntity } from '../../shared/tests/make-entity';
import {
  createMockEntityManager,
  MockedRepository,
  mockRepository,
} from '../../shared/tests/mock-repository';

import { PersonEntity } from './entities/person.entity';
import { PeopleService } from './people.service';

describe('[PeopleService]: сервис физических лиц', () => {
  let service: PeopleService;
  let repo: MockedRepository<PersonEntity>;
  let filesService: jest.Mocked<FilesService>;
  let astralEventsService: jest.Mocked<AstralEventsService>;

  beforeEach(async () => {
    repo = mockRepository<PersonEntity>();
    filesService = { deleteS3File: jest.fn() } as any;
    astralEventsService = { publishEvent: jest.fn() } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PeopleService,
        { provide: getRepositoryToken(PersonEntity), useValue: repo },
        { provide: FilesService, useValue: filesService },
        { provide: AstralEventsService, useValue: astralEventsService },
      ],
    }).compile();

    service = module.get(PeopleService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('[create]: создание физ. лица', () => {
    it('Должен создать и сохранить персону через переданный em', async () => {
      const em = createMockEntityManager();
      const spaceId = randomUUID();
      const dto: any = {
        firstName: 'Иван',
        lastName: 'Иванов',
        patronymic: 'Иванович',
        phoneNumber: '+79991234567',
        email: 'ivan@example.com',
        passportSeries: '1234',
        passportNumber: '567890',
        inn: '123456789012',
        snils: '12345678901',
        birthDate: new Date('1990-01-01'),
        issueDate: new Date('2010-01-01'),
        issuer: 'УФМС',
        birthPlace: 'Москва',
        departmentCode: '770-001',
      };
      const savedPerson = makeEntity(PersonEntity, { spaceId, ...dto });
      (em.create as jest.Mock).mockReturnValue(savedPerson);
      (em.save as jest.Mock).mockResolvedValue(savedPerson);

      const result = await service.create(spaceId, dto, em as unknown as EntityManager);

      expect(em.create).toHaveBeenCalledWith(
        PersonEntity,
        expect.objectContaining({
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
        }),
      );
      expect(em.save).toHaveBeenCalledWith(savedPerson);
      expect(result).toBe(savedPerson);
    });
  });

  describe('[attachPassportScan]: прикрепление скана паспорта', () => {
    const spaceId = randomUUID();

    it('Должен выбросить NotFoundException, если персона не найдена', async () => {
      repo.findOneBy.mockResolvedValue(null);

      await expect(service.attachPassportScan(spaceId, randomUUID(), randomUUID())).rejects.toThrow(
        NotFoundException,
      );
    });

    it('Должен обновить passportScanFileId и сохранить персону', async () => {
      const fileId = randomUUID();
      const person = makeEntity(PersonEntity, { spaceId, passportScanFileId: null });
      const saved = makeEntity(PersonEntity, { spaceId, passportScanFileId: fileId });
      repo.findOneBy.mockResolvedValue(person);
      repo.save.mockResolvedValue(saved);

      const result = await service.attachPassportScan(spaceId, person.id, fileId);

      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({ passportScanFileId: fileId }),
      );
      expect(result).toBe(saved);
    });
  });

  describe('[deletePassportScan]: удаление скана паспорта', () => {
    const spaceId = randomUUID();

    it('Должен выбросить NotFoundException, если персона не найдена', async () => {
      repo.manager.findOneBy.mockResolvedValue(null);

      await expect(service.deletePassportScan(spaceId, randomUUID())).rejects.toThrow(
        NotFoundException,
      );
    });

    it('Должен вернуть без удаления, если скан паспорта не прикреплен', async () => {
      const person = makeEntity(PersonEntity, { spaceId, passportScanFileId: null });
      repo.manager.findOneBy.mockResolvedValue(person);

      await service.deletePassportScan(spaceId, person.id);

      expect(repo.manager.delete).not.toHaveBeenCalled();
      expect(filesService.deleteS3File).not.toHaveBeenCalled();
    });

    it('Должен удалить файл из БД и S3, если скан паспорта прикреплен', async () => {
      const fileId = randomUUID();
      const person = makeEntity(PersonEntity, { spaceId, passportScanFileId: fileId });
      repo.manager.findOneBy.mockResolvedValue(person);
      repo.manager.save.mockResolvedValue({ ...person, passportScanFileId: null });
      filesService.deleteS3File.mockResolvedValue(undefined as any);

      await service.deletePassportScan(spaceId, person.id);

      expect(repo.manager.delete).toHaveBeenCalled();
      expect(filesService.deleteS3File).toHaveBeenCalledWith(fileId);
    });
  });

  describe('[attachNqesApplication]: прикрепление заявления на выпуск УНЭП', () => {
    const spaceId = randomUUID();

    it('Должен выбросить NotFoundException, если персона не найдена', async () => {
      repo.findOneBy.mockResolvedValue(null);

      await expect(
        service.attachNqesApplication(spaceId, randomUUID(), randomUUID()),
      ).rejects.toThrow(NotFoundException);
    });

    it('Должен обновить nqesApplicationFileId и сохранить персону', async () => {
      const fileId = randomUUID();
      const person = makeEntity(PersonEntity, { spaceId, nqesApplicationFileId: null });
      const saved = makeEntity(PersonEntity, { spaceId, nqesApplicationFileId: fileId });
      repo.findOneBy.mockResolvedValue(person);
      repo.save.mockResolvedValue(saved);

      const result = await service.attachNqesApplication(spaceId, person.id, fileId);

      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({ nqesApplicationFileId: fileId }),
      );
      expect(result).toBe(saved);
    });
  });

  describe('[deleteNqesApplication]: удаление заявления на выпуск УНЭП', () => {
    const spaceId = randomUUID();

    it('Должен вернуть без удаления, если заявление не прикреплено', async () => {
      const person = makeEntity(PersonEntity, { spaceId, nqesApplicationFileId: null });
      repo.manager.findOneBy.mockResolvedValue(person);

      await service.deleteNqesApplication(spaceId, person.id);

      expect(repo.manager.delete).not.toHaveBeenCalled();
      expect(filesService.deleteS3File).not.toHaveBeenCalled();
    });

    it('Должен удалить файл из БД и S3, если заявление прикреплено', async () => {
      const fileId = randomUUID();
      const person = makeEntity(PersonEntity, { spaceId, nqesApplicationFileId: fileId });
      repo.manager.findOneBy.mockResolvedValue(person);
      repo.manager.save.mockResolvedValue({ ...person, nqesApplicationFileId: null });
      filesService.deleteS3File.mockResolvedValue(undefined as any);

      await service.deleteNqesApplication(spaceId, person.id);

      expect(repo.manager.delete).toHaveBeenCalled();
      expect(filesService.deleteS3File).toHaveBeenCalledWith(fileId);
    });
  });

  describe('[attachConsentPdn]: прикрепление скана согласия на ПДн', () => {
    const spaceId = randomUUID();

    it('Должен выбросить NotFoundException, если персона не найдена', async () => {
      repo.findOneBy.mockResolvedValue(null);

      await expect(service.attachConsentPdn(spaceId, randomUUID(), randomUUID())).rejects.toThrow(
        NotFoundException,
      );
    });

    it('Должен обновить consentPdnFileId и сохранить персону', async () => {
      const fileId = randomUUID();
      const person = makeEntity(PersonEntity, { spaceId, consentPdnFileId: null });
      const saved = makeEntity(PersonEntity, { spaceId, consentPdnFileId: fileId });
      repo.findOneBy.mockResolvedValue(person);
      repo.save.mockResolvedValue(saved);

      const result = await service.attachConsentPdn(spaceId, person.id, fileId);

      expect(repo.save).toHaveBeenCalledWith(expect.objectContaining({ consentPdnFileId: fileId }));
      expect(result).toBe(saved);
    });
  });

  describe('[deleteConsentPdn]: удаление скана согласия на ПДн', () => {
    const spaceId = randomUUID();

    it('Должен вернуть без удаления, если согласие не прикреплено', async () => {
      const person = makeEntity(PersonEntity, { spaceId, consentPdnFileId: null });
      repo.manager.findOneBy.mockResolvedValue(person);

      await service.deleteConsentPdn(spaceId, person.id);

      expect(repo.manager.delete).not.toHaveBeenCalled();
      expect(filesService.deleteS3File).not.toHaveBeenCalled();
    });

    it('Должен удалить файл из БД и S3, если согласие прикреплено', async () => {
      const fileId = randomUUID();
      const person = makeEntity(PersonEntity, { spaceId, consentPdnFileId: fileId });
      repo.manager.findOneBy.mockResolvedValue(person);
      repo.manager.save.mockResolvedValue({ ...person, consentPdnFileId: null });
      filesService.deleteS3File.mockResolvedValue(undefined as any);

      await service.deleteConsentPdn(spaceId, person.id);

      expect(repo.manager.delete).toHaveBeenCalled();
      expect(filesService.deleteS3File).toHaveBeenCalledWith(fileId);
    });
  });

  describe('[update]: обновление данных физ. лица', () => {
    const spaceId = randomUUID();

    it('Должен выбросить NotFoundException, если персона не найдена', async () => {
      repo.manager.findOne.mockResolvedValue(null);

      await expect(service.update(spaceId, randomUUID(), {})).rejects.toThrow(NotFoundException);
    });

    it('Должен сохранить обновленную персону без отправки события, если нет nqesAbonentId', async () => {
      const person = makeEntity(PersonEntity, {
        spaceId,
        phoneNumber: '+79991111111',
        nqesAbonentId: null,
        nqesCertificates: [],
      });
      const updated = makeEntity(PersonEntity, { ...person, phoneNumber: '+79992222222' });
      repo.manager.findOne.mockResolvedValue(person);
      repo.manager.merge.mockReturnValue(updated);
      repo.manager.save.mockResolvedValue(updated);

      const result = await service.update(spaceId, person.id, { phoneNumber: '+79992222222' });

      expect(result).toBe(updated);
      expect(astralEventsService.publishEvent).not.toHaveBeenCalled();
    });

    it('Должен отправить событие, если изменился номер телефона и есть nqesAbonentId с сертификатами', async () => {
      const holderId = randomUUID();
      const person = makeEntity(PersonEntity, {
        spaceId,
        phoneNumber: '+79991111111',
        nqesAbonentId: 'abonent-123',
        nqesCertificates: [{ holderId } as any],
      });
      const updated = makeEntity(PersonEntity, {
        ...person,
        phoneNumber: '+79992222222',
        nqesAbonentId: 'abonent-123',
        nqesCertificates: [{ holderId } as any],
      });
      repo.manager.findOne.mockResolvedValue(person);
      repo.manager.merge.mockReturnValue(updated);
      repo.manager.save.mockResolvedValue(updated);
      astralEventsService.publishEvent.mockResolvedValue({ id: randomUUID() } as any);

      const result = await service.update(spaceId, person.id, { phoneNumber: '+79992222222' });

      expect(result).toBe(updated);
      expect(astralEventsService.publishEvent).toHaveBeenCalledTimes(1);
    });

    it('Не должен отправлять событие, если данные не изменились', async () => {
      const phone = '+79991111111';
      const email = 'same@example.com';
      const person = makeEntity(PersonEntity, {
        spaceId,
        phoneNumber: phone,
        email,
        nqesAbonentId: 'abonent-123',
        nqesCertificates: [{ holderId: randomUUID() } as any],
      });
      repo.manager.findOne.mockResolvedValue(person);
      repo.manager.merge.mockReturnValue(person);
      repo.manager.save.mockResolvedValue(person);

      await service.update(spaceId, person.id, { phoneNumber: phone, email });

      expect(astralEventsService.publishEvent).not.toHaveBeenCalled();
    });
  });
});

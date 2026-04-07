import { HttpService } from '@nestjs/axios';
import {
  HttpException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import FormData from 'form-data';
import { randomUUID } from 'node:crypto';
import { of, throwError } from 'rxjs';

import { FilesService } from '../../files/files.service';
import { MailService } from '../../mail/mail.service';
import { makeEntity } from '../../shared/tests/make-entity';
import { MockedRepository, mockRepository } from '../../shared/tests/mock-repository';
import { OrganizationEntity } from '../organizations/entities/organization.entity';
import { PersonEntity } from '../people/entities/person.entity';

import { PoaEntity, PoaStatus } from './entities/poa.entity';
import { PoasService } from './poas.service';

const FRONTEND_HOST = 'http://localhost:3000';

describe('[PoasService]: сервис доверенностей', () => {
  let service: PoasService;
  let repo: MockedRepository<PoaEntity>;
  let orgRepo: MockedRepository<OrganizationEntity>;
  let personRepo: MockedRepository<PersonEntity>;
  let httpService: jest.Mocked<HttpService>;
  let mailService: jest.Mocked<MailService>;

  beforeEach(async () => {
    repo = mockRepository<PoaEntity>();
    orgRepo = mockRepository<OrganizationEntity>();
    personRepo = mockRepository<PersonEntity>();

    httpService = {
      get: jest.fn(),
      post: jest.fn(),
      put: jest.fn(),
      delete: jest.fn(),
    } as any;

    mailService = { sendMail: jest.fn().mockResolvedValue(undefined) } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PoasService,
        { provide: HttpService, useValue: httpService },
        { provide: getRepositoryToken(PoaEntity), useValue: repo },
        { provide: getRepositoryToken(OrganizationEntity), useValue: orgRepo },
        { provide: getRepositoryToken(PersonEntity), useValue: personRepo },
        { provide: MailService, useValue: mailService },
        { provide: ConfigService, useValue: { get: jest.fn().mockReturnValue(FRONTEND_HOST) } },
        {
          provide: FilesService,
          useValue: { uploadFileAsBuffer: jest.fn().mockResolvedValue({ id: 'fileId1' }) },
        },
      ],
    }).compile();

    service = module.get(PoasService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('[getList]: получение списка доверенностей', () => {
    const spaceId = randomUUID();

    const makeListResponse = (poaNumbers: string[]) =>
      of({
        data: {
          data: poaNumbers.map((poaNumber) => ({ poaNumber })),
          meta: { totalCount: poaNumbers.length },
        },
      }) as any;

    it('Должен запросить черновики при type=drafts', async () => {
      const poaId = randomUUID();
      const poa = makeEntity(PoaEntity, {
        id: poaId,
        spaceId,
        number: 'NUM-1',
        representativePerson: makeEntity(PersonEntity),
      });
      httpService.get.mockReturnValue(makeListResponse([poaId]));
      repo.find.mockResolvedValue([poa]);

      const result = await service.getList(spaceId, { type: 'drafts' });

      expect(httpService.get).toHaveBeenCalledWith(expect.stringContaining('draft-poas'), {});
      expect(result.data).toHaveLength(1);
      expect(result.meta.totalCount).toBe(1);
    });

    it('Должен запросить опубликованные при type=published', async () => {
      httpService.get.mockReturnValue(makeListResponse([]));
      repo.find.mockResolvedValue([]);

      await service.getList(spaceId, { type: 'published' });

      expect(httpService.get).toHaveBeenCalledWith(expect.stringContaining('get-published'), {});
    });

    it('Должен добавить &Status=Active при type=published и active=true', async () => {
      httpService.get.mockReturnValue(makeListResponse([]));
      repo.find.mockResolvedValue([]);

      await service.getList(spaceId, { type: 'published', active: true });

      expect(httpService.get).toHaveBeenCalledWith(expect.stringContaining('Status=Active'), {});
    });

    it('Должен отфильтровать доверенности, которых нет в БД', async () => {
      const poaId1 = randomUUID();
      const poaId2 = randomUUID();
      const poa1 = makeEntity(PoaEntity, {
        id: poaId1,
        spaceId,
        number: 'NUM-1',
        representativePerson: makeEntity(PersonEntity),
      });
      httpService.get.mockReturnValue(makeListResponse([poaId1, poaId2]));
      repo.find.mockResolvedValue([poa1]);

      const result = await service.getList(spaceId, {});

      expect(result.data).toHaveLength(1);
      expect(result.data[0].poaNumber).toBe(poaId1);
      expect(result.meta.totalCount).toBe(1);
    });
  });

  describe('[createPoa]: создание доверенности', () => {
    const spaceId = randomUUID();

    const makeDto = (poaNumber: string | null = null) =>
      ({
        isOrganizationIp: false,
        manager: {
          firstName: 'Иван',
          lastName: 'Иванов',
          patronymic: null,
          inn: '1234567890',
          kpp: '123456789',
          ogrn: '1234567890123',
          orgnizationName: 'ООО Тест',
          regionCode: '77',
          address: 'Москва',
          personId: randomUUID(),
          id: randomUUID(),
          innFiz: '123456789012',
          snilsFiz: '12345678901',
        },
        employee: {
          firstName: 'Пётр',
          lastName: 'Петров',
          patronymic: null,
          inn: '0987654321',
          snils: '09876543210',
          passportData: '1234 567890',
          issueDate: '2010-01-01',
          departmentCode: '100-100',
          issuer: 'ОВД',
          birthDate: '1990-01-01',
          position: 'Менеджер',
          id: randomUUID(),
        },
        startDate: '2024-01-01',
        endDate: '2025-01-01',
        empowerment: 'Подписание документов',
        internalNumber: 'INT-001',
        poaNumber,
      }) as any;

    it('Должен создать черновик, сохранить в БД и вернуть { success: true }', async () => {
      const newPoaNumber = 'FNS-NEW-001';
      const dto = makeDto(null);

      httpService.post.mockReturnValue(of({ data: { poaNumber: newPoaNumber } }) as any);
      httpService.put.mockReturnValue(of({ data: {} }) as any);
      repo.save.mockResolvedValue({} as any);

      const result = await service.createPoa(spaceId, dto);

      expect(result).toEqual({ success: true });
      expect(repo.save).toHaveBeenCalledWith({
        id: newPoaNumber,
        spaceId,
        status: PoaStatus.DRAFT,
        createdAt: expect.any(Date),
        principalPersonId: dto.manager.personId,
        representativePersonId: dto.employee.id,
        organizationId: dto.manager.id,
        number: dto.internalNumber,
        dateStart: dto.startDate,
        dateEnd: dto.endDate,
      });
      expect(httpService.put).toHaveBeenCalledWith(
        `/corporate-api/v1/draft-poas/FNS/${newPoaNumber}`,
        expect.objectContaining({
          relationshipType: 'Unified',
          poaUnified: expect.objectContaining({
            startDate: dto.startDate,
            endDate: dto.endDate,
            internalPoaNumber: dto.internalNumber,
            empowerment: expect.objectContaining({ description: dto.empowerment }),
          }),
        }),
        {},
      );
    });

    it('Должен обновить существующую доверенность и вернуть { success: true }', async () => {
      const existingPoaNumber = randomUUID();
      const dto = makeDto(existingPoaNumber);

      httpService.put.mockReturnValue(of({ data: {} }) as any);
      repo.update.mockResolvedValue({} as any);

      const result = await service.createPoa(spaceId, dto);

      expect(result).toEqual({ success: true });
      expect(repo.update).toHaveBeenCalledWith(existingPoaNumber, {
        principalPersonId: dto.manager.personId,
        representativePersonId: dto.employee.id,
        organizationId: dto.manager.id,
        number: dto.internalNumber,
        dateStart: dto.startDate,
        dateEnd: dto.endDate,
      });
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('Должен вернуть { success: false, errors, errorTitle } при HttpException', async () => {
      const dto = makeDto(null);
      const newPoaNumber = 'FNS-ERR-001';
      const errorData = { errors: { field1: ['Ошибка ', 'поля'] }, title: 'Заголовок ошибки' };

      httpService.post.mockReturnValue(of({ data: { poaNumber: newPoaNumber } }) as any);
      httpService.put.mockImplementationOnce(() => {
        throw new HttpException(errorData, HttpStatus.BAD_REQUEST);
      });

      const result = await service.createPoa(spaceId, dto);

      expect(result).toEqual({
        success: false,
        errors: ['Ошибка поля'],
        errorTitle: 'Заголовок ошибки',
      });
    });

    it('Должен вернуть { success: false } при неизвестной ошибке', async () => {
      const dto = makeDto(null);
      httpService.post.mockReturnValue(of({ data: { poaNumber: 'FNS-X' } }) as any);
      httpService.put.mockImplementationOnce(() => {
        throw new Error('network error');
      });

      const result = await service.createPoa(spaceId, dto);

      expect(result).toEqual({ success: false });
    });
  });

  describe('[uploadPoa]: загрузка доверенности из XML', () => {
    const makePoaXml = (opts: {
      poaNumber?: string;
      tipDoverit?: string;
      innOrg?: string;
      withAddress?: boolean;
      innRep?: string;
    }) => {
      const {
        poaNumber = 'POA-001',
        tipDoverit = '1',
        innOrg = '1234567890',
        withAddress = true,
        innRep = '0987654321',
      } = opts;

      const orgBlock =
        tipDoverit === '1'
          ? `<РосОргДовер><СвРосОрг ИННЮЛ="${innOrg}">${withAddress ? '<АдрРег>Москва</АдрРег>' : ''}</СвРосОрг></РосОргДовер>`
          : `<ИПДовер ИННФЛ="${innOrg}"/>`;

      return `<?xml version="1.0" encoding="UTF-8"?>
<Доверенность><Документ><Довер>
  <СвДов НомДовер="${poaNumber}"/>
  <СвДоверит ТипДоверит="${tipDoverit}"><Доверит>${orgBlock}</Доверит></СвДоверит>
  <СвУпПред><Пред><СведФизЛ ИННФЛ="${innRep}"/></Пред></СвУпПред>
</Довер></Документ></Доверенность>`;
    };

    it('Должен выбросить HttpException при некорректном XML', async () => {
      const poaFile = { buffer: Buffer.from('not valid xml at all !!!') } as any;

      await expect(service.uploadPoa(poaFile)).rejects.toThrow(
        new HttpException('Некорректный файл', HttpStatus.BAD_REQUEST),
      );
    });

    it('Должен выбросить HttpException, если организация не найдена', async () => {
      const xml = makePoaXml({ innOrg: '9999999999' });
      const poaFile = { buffer: Buffer.from(xml) } as any;
      orgRepo.findOne.mockResolvedValue(null);

      await expect(service.uploadPoa(poaFile)).rejects.toThrow(
        new HttpException('Организация с данным ИНН не найдена', HttpStatus.BAD_REQUEST),
      );
    });

    it('Должен выбросить HttpException, если сотрудник не найден', async () => {
      const xml = makePoaXml({ innOrg: '1234567890', innRep: '0000000000' });
      const poaFile = { buffer: Buffer.from(xml) } as any;
      orgRepo.findOne.mockResolvedValue(makeEntity(OrganizationEntity, { inn: '1234567890' }));
      personRepo.findOne.mockResolvedValue(null);

      await expect(service.uploadPoa(poaFile)).rejects.toThrow(
        new HttpException('Сотрудник с данным ИНН не найден', HttpStatus.BAD_REQUEST),
      );
    });

    it('Должен выбросить HttpException, если у организации не указан адрес', async () => {
      const xml = makePoaXml({ tipDoverit: '1', withAddress: false });
      const poaFile = { buffer: Buffer.from(xml) } as any;

      await expect(service.uploadPoa(poaFile)).rejects.toThrow(
        new HttpException('Не указан адрес организации', HttpStatus.BAD_REQUEST),
      );
    });

    it('Должен вернуть true при успешной загрузке и передать корректные данные в POST', async () => {
      const xml = makePoaXml({ poaNumber: 'POA-SUCCESS' });
      const poaBuffer = Buffer.from(xml);
      const signBuffer = Buffer.from('signature-data');
      const poaFile = { buffer: poaBuffer } as any;
      const signFile = { buffer: signBuffer } as any;

      orgRepo.findOne.mockResolvedValue(makeEntity(OrganizationEntity, { inn: '1234567890' }));
      personRepo.findOne.mockResolvedValue(makeEntity(PersonEntity, { inn: '0987654321' }));
      httpService.post.mockReturnValue(of({ data: {} }) as any);

      const appendSpy = jest.spyOn(FormData.prototype, 'append');

      const result = await service.uploadPoa(poaFile, signFile);

      expect(result).toBe(true);
      expect(appendSpy).toHaveBeenCalledWith('poaNumber', 'POA-SUCCESS');
      expect(appendSpy).toHaveBeenCalledWith('files[]', poaBuffer);
      expect(appendSpy).toHaveBeenCalledWith('files[]', signBuffer);
      expect(httpService.post).toHaveBeenCalledWith(
        '/corporate-api/v1/poas/FNS/POA-SUCCESS/send-poa',
        expect.any(FormData),
        expect.objectContaining({ headers: expect.any(Object) }),
      );
    });
  });

  describe('[downloadPoa]: скачивание файла доверенности', () => {
    it('Должен вернуть данные файла при успешном запросе', async () => {
      const poaId = randomUUID();
      const fileData = Buffer.from('pdf-content');
      httpService.get.mockReturnValue(of({ data: fileData }) as any);

      const result = await service.downloadPoa(poaId, 'pdf');

      expect(result).toBe(fileData);
      expect(httpService.get).toHaveBeenCalledWith(
        expect.stringContaining(poaId),
        expect.objectContaining({ responseType: 'arraybuffer' }),
      );
    });

    it('Должен перебросить HttpException', async () => {
      const poaId = randomUUID();
      httpService.get.mockImplementationOnce(() => {
        throw new HttpException('Not Found', HttpStatus.NOT_FOUND);
      });

      await expect(service.downloadPoa(poaId, 'pdf')).rejects.toThrow(HttpException);
    });

    it('Должен выбросить InternalServerErrorException для неизвестных ошибок', async () => {
      const poaId = randomUUID();
      httpService.get.mockImplementationOnce(() => {
        throw new Error('network error');
      });

      await expect(service.downloadPoa(poaId, 'pdf')).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('[createPoasDraft]: создание черновика доверенности', () => {
    it('Должен вернуть номер созданного черновика', async () => {
      const poaNumber = 'FNS-ABC-123';
      httpService.post.mockReturnValue(of({ data: { poaNumber } }) as any);

      const result = await service.createPoasDraft();

      expect(httpService.post).toHaveBeenCalledWith(expect.stringContaining('draft-poas'), {}, {});
      expect(result).toBe(poaNumber);
    });
  });

  describe('[deletePoaDraft]: удаление черновика доверенности', () => {
    it('Должен вернуть true при успешном удалении', async () => {
      httpService.delete.mockReturnValue(of({ data: {} }) as any);

      const result = await service.deletePoaDraft('poa-id');

      expect(result).toBe(true);
    });

    it('Должен вернуть false при ошибке HTTP', async () => {
      httpService.delete.mockReturnValue(
        throwError(() => ({ response: { data: 'Not found', status: 404 } })),
      );

      const result = await service.deletePoaDraft('poa-id');

      expect(result).toBe(false);
    });
  });

  describe('[getById]: получение доверенности по id', () => {
    const spaceId = randomUUID();
    const poaNumber = randomUUID();

    it('Должен выбросить HttpException, если доверенность не найдена в БД', async () => {
      httpService.get.mockReturnValue(of({ data: { poaNumber, data: {} } }) as any);
      repo.findOne.mockResolvedValue(null);

      await expect(service.getById(spaceId, poaNumber)).rejects.toThrow(
        new HttpException('Ошибка при загрузке доверенности', HttpStatus.BAD_REQUEST),
      );
    });

    it('Должен выбросить HttpException, если spaceId доверенности не совпадает', async () => {
      httpService.get.mockReturnValue(of({ data: { poaNumber, data: {} } }) as any);
      const poa = makeEntity(PoaEntity, { id: poaNumber, spaceId: randomUUID() });
      repo.findOne.mockResolvedValue(poa);

      await expect(service.getById(spaceId, poaNumber)).rejects.toThrow(
        new HttpException('Ошибка при загрузке доверенности', HttpStatus.BAD_REQUEST),
      );
    });

    it('Должен вернуть данные доверенности при совпадении spaceId', async () => {
      const poa = makeEntity(PoaEntity, {
        id: poaNumber,
        spaceId,
        status: PoaStatus.DRAFT,
        principalPersonId: randomUUID(),
        principalSignatureFileId: null,
      });
      httpService.get.mockReturnValue(
        of({ data: { poaNumber, data: {}, currentStage: null, rejectionReason: null } }) as any,
      );
      repo.findOne.mockResolvedValue(poa);

      const result = await service.getById(spaceId, poaNumber);

      expect(result.data).toMatchObject({
        status: PoaStatus.DRAFT,
        principalPersonId: poa.principalPersonId,
      });
    });
  });

  describe('[sendDraftToSign]: отправка черновика на подпись', () => {
    it('Должен выбросить NotFoundException, если доверенность не найдена', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(service.sendDraftToSign('poa-id')).rejects.toThrow(
        new NotFoundException('Доверенность не найдена'),
      );
    });

    it('Должен обновить статус на SENT и отправить email, если у принципала есть почта', async () => {
      const poa = makeEntity(PoaEntity, {
        status: PoaStatus.DRAFT,
        principalPerson: makeEntity(PersonEntity, { email: 'principal@example.com' }),
      });
      repo.findOne.mockResolvedValue(poa);
      repo.update.mockResolvedValue({ affected: 1 } as any);

      await service.sendDraftToSign(poa.id);

      expect(repo.update).toHaveBeenCalledWith(poa.id, { status: PoaStatus.SENT });
      expect(mailService.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'principal@example.com',
          subject: 'Подпишите доверенность',
        }),
      );
    });

    it('Должен обновить статус без отправки email, если у принципала нет почты', async () => {
      const poa = makeEntity(PoaEntity, {
        status: PoaStatus.DRAFT,
        principalPerson: makeEntity(PersonEntity, { email: null }),
      });
      repo.findOne.mockResolvedValue(poa);
      repo.update.mockResolvedValue({ affected: 1 } as any);

      await service.sendDraftToSign(poa.id);

      expect(repo.update).toHaveBeenCalledWith(poa.id, { status: PoaStatus.SENT });
      expect(mailService.sendMail).not.toHaveBeenCalled();
    });
  });

  describe('[getPoaXml]: получение XML-файла доверенности', () => {
    const spaceId = randomUUID();

    it('Должен выбросить NotFoundException, если доверенность не найдена', async () => {
      repo.findOneBy.mockResolvedValue(null);

      await expect(service.getPoaXml(spaceId, randomUUID())).rejects.toThrow(
        new NotFoundException('Доверенность не найдена'),
      );
    });

    it('Должен вернуть HTTP-ответ при успешном запросе', async () => {
      const poa = makeEntity(PoaEntity, { spaceId });
      const xmlBuffer = Buffer.from('<poa>xml</poa>');
      repo.findOneBy.mockResolvedValue(poa);
      httpService.post.mockReturnValue(of({ data: xmlBuffer, status: 200 }) as any);

      const result = await service.getPoaXml(spaceId, poa.id);

      expect(result).toEqual(expect.objectContaining({ data: xmlBuffer }));
    });
  });

  describe('[sendToRegistry]: отправка доверенности в реестр', () => {
    const spaceId = randomUUID();

    it('Должен выбросить NotFoundException, если доверенность не найдена', async () => {
      repo.findOneBy.mockResolvedValue(null);

      const dto: any = {
        poaFile: { buffer: Buffer.from('xml') },
        signatureFile: { buffer: Buffer.from('sig') },
      };

      await expect(service.sendToRegistry(spaceId, randomUUID(), dto)).rejects.toThrow(
        new NotFoundException('Доверенность не найдена'),
      );
    });

    it('Должен вернуть HTTP-ответ при успешной отправке', async () => {
      const poa = makeEntity(PoaEntity, { spaceId });
      repo.findOneBy.mockResolvedValue(poa);
      const httpResponse = { data: {}, status: 200 };
      httpService.post.mockReturnValue(of(httpResponse) as any);

      const dto: any = {
        poaFile: { buffer: Buffer.from('xml') },
        signatureFile: { buffer: Buffer.from('sig') },
      };

      const result = await service.sendToRegistry(spaceId, poa.id, dto);

      expect(result).toEqual(httpResponse);
    });

    it('Должен выбросить InternalServerErrorException, если не удалось загрузить файл подписи', async () => {
      const poa = makeEntity(PoaEntity, { spaceId });
      repo.findOneBy.mockResolvedValue(poa);
      httpService.post.mockReturnValue(of({ data: {}, status: 200 }) as any);

      (repo.manager.transaction as jest.Mock).mockImplementation(async (cb: any) => cb({}));
      (service as any).filesService.uploadFileAsBuffer.mockRejectedValueOnce(
        new Error('upload failed'),
      );

      const dto: any = {
        poaFile: { buffer: Buffer.from('xml') },
        signatureFile: { buffer: Buffer.from('sig') },
      };

      await expect(service.sendToRegistry(spaceId, poa.id, dto)).rejects.toThrow(
        new InternalServerErrorException('Не удалось загрузить файл подписи'),
      );
    });

    it('Должен выбросить InternalServerErrorException, если не удалось загрузить xml файл доверенности', async () => {
      const poa = makeEntity(PoaEntity, { spaceId });
      repo.findOneBy.mockResolvedValue(poa);
      httpService.post.mockReturnValue(of({ data: {}, status: 200 }) as any);

      (repo.manager.transaction as jest.Mock).mockImplementation(async (cb: any) => cb({}));
      (service as any).filesService.uploadFileAsBuffer
        .mockResolvedValueOnce({ id: 'sig-file-id' }) // signature upload succeeds
        .mockRejectedValueOnce(new Error('upload failed')); // xml upload fails

      const dto: any = {
        poaFile: { buffer: Buffer.from('xml') },
        signatureFile: { buffer: Buffer.from('sig') },
      };

      await expect(service.sendToRegistry(spaceId, poa.id, dto)).rejects.toThrow(
        new InternalServerErrorException('Не удалось загрузить xml файл доверенности'),
      );
    });
  });
});

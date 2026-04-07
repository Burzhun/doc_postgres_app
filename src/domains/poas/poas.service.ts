import { MemoryStoredFile } from 'nestjs-form-data';
import { HttpService } from '@nestjs/axios';
import {
  HttpException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { XMLParser } from 'fast-xml-parser';
import FormData from 'form-data';
import { catchError, firstValueFrom, lastValueFrom } from 'rxjs';
import { formatDepartmentCode } from 'src/shared/lib/utils';
import { FindOptionsWhere, Repository } from 'typeorm';

import { FileEntity } from '../../files/entities/file.entity';
import { FilesService } from '../../files/files.service';
import { MailService } from '../../mail/mail.service';
import { OrganizationEntity } from '../organizations/entities/organization.entity';
import { PersonEntity } from '../people/entities/person.entity';
import { PersonCompactResponse } from '../people/responses/person.response';

import { CreatePoaDto } from './dto/create-dto';
import { SignPoaDto } from './dto/sign.dto';
import { PoaEntity, PoaStatus } from './entities/poa.entity';
import { PoaCreateResponse } from './responses/create.poa.response';
import { PoaCurrentStage, PoaResponse } from './responses/poa.response';
import { PoasCompactListItemResponse, PoasListResponse } from './responses/poas-list.response';
import { CreatePoasDraftResponse, CreatePoasError } from './types';

const defaultPoasLimit = 1000;

@Injectable()
export class PoasService {
  private readonly logger = new Logger(PoasService.name);

  constructor(
    private readonly httpService: HttpService,
    @InjectRepository(PoaEntity) private readonly repo: Repository<PoaEntity>,
    @InjectRepository(OrganizationEntity) private readonly orgRepo: Repository<OrganizationEntity>,
    @InjectRepository(PersonEntity) private readonly personRepo: Repository<PersonEntity>,
    private readonly mailService: MailService,
    private readonly configService: ConfigService,
    private readonly filesService: FilesService,
  ) {}

  async getList(
    spaceId: string,
    params: {
      type?: string;
      organizationId?: string;
      representativeId?: string;
      active?: boolean;
    },
  ) {
    let url = `/corporate-api/v1/draft-poas?Count=${defaultPoasLimit}`;
    const isPublished = params.type === 'published';
    if (isPublished) {
      url = `/corporate-api/v1/poas/get-published?Count=${defaultPoasLimit}`;
      if (params.active) {
        url += `&Status=Active`;
      }
    }
    const response = await firstValueFrom(
      this.httpService.get<PoasListResponse>(url, {}).pipe(
        catchError((e) => {
          throw new HttpException(e.response.data, e.response.status);
        }),
      ),
    );
    const whereFilter: FindOptionsWhere<PoaEntity> = {
      spaceId,
    };
    if (!isPublished) {
      whereFilter.status = params.type === 'drafts' ? PoaStatus.DRAFT : PoaStatus.SENT;
    }

    if (params.organizationId) {
      whereFilter.organizationId = params.organizationId;
    }
    if (params.representativeId) {
      whereFilter.representativePersonId = params.representativeId;
    }

    const filteredPoasArr = await this.repo.find({
      where: whereFilter,
      select: { id: true, number: true },
      relations: { representativePerson: true },
    });

    const filteredPoas = new Map(filteredPoasArr.map((p) => [p.id, p]));

    response.data.data = response.data.data
      .filter((t) => filteredPoas.has(t.poaNumber))
      .map((p) => {
        p['number'] = filteredPoas.get(p.poaNumber)!.number;
        p['representativePerson'] = filteredPoas.get(p.poaNumber)!.representativePerson!;
        return p;
      });
    response.data.meta.totalCount = response.data.data.length;
    return response.data;
  }

  async getPublishedListByOrganizationId(
    spaceId: string,
    organizationId: string,
  ): Promise<PoasCompactListItemResponse[]> {
    const list = await this.getList(spaceId, { type: 'published', organizationId });

    return list.data.map(
      (poa): PoasCompactListItemResponse => ({
        id: poa.poaNumber,
        number: poa.number,
        startDate: poa.startDate as unknown as string,
        endDate: poa.endDate as unknown as string,
        status: poa.status!,
        representativePerson: poa.representativePerson! as PersonCompactResponse,
      }),
    );
  }

  async getById(spaceId: string, poaId: string, isPublished = false) {
    const url = `/corporate-api/v1/${!isPublished ? 'draft-poas' : 'poas'}/FNS/${poaId}`;
    const response = await firstValueFrom(
      this.httpService.get<PoaResponse>(url, {}).pipe(
        catchError((e) => {
          throw new HttpException(e.response.data, e.response.status);
        }),
      ),
    );
    const poaEntity = await this.repo.findOne({
      where: { id: response.data.poaNumber },
    });
    if (!poaEntity || poaEntity?.spaceId !== spaceId) {
      throw new HttpException('Ошибка при загрузке доверенности', HttpStatus.BAD_REQUEST);
    }

    // console.log(response, JSON.stringify(response.data, null, 2));

    response.data.data = {
      ...response.data.data,
      // @ts-expect-error
      currentStage: response.data.currentStage as PoaCurrentStage,
      // @ts-expect-error
      rejectionReason: response.data.rejectionReason as string | null | undefined,
      status: poaEntity.status,
      principalPersonId: poaEntity.principalPersonId,
      principalSignatureFileId: poaEntity.principalSignatureFileId,
    };

    return response.data;
  }

  async createPoa(spaceId: string, dto: CreatePoaDto): Promise<PoaCreateResponse> {
    try {
      const principals = dto.isOrganizationIp
        ? [
            {
              principalType: 'IndividualEntrepreneur',
              IndividualEntrepreneur: {
                fullName: {
                  name: dto.manager?.firstName,
                  surname: dto.manager?.lastName,
                  patronymic: dto.manager?.patronymic,
                },
                inn: dto.manager.inn,
                snils: dto.manager.snilsFiz,
                ogrnip: dto.manager.ogrn,
              },
            },
          ]
        : [
            {
              principalType: 'RusOrganization',
              rusOrganization: {
                name: dto.manager.orgnizationName,
                inn: dto.manager.inn,
                kpp: dto.manager.kpp,
                ogrn: dto.manager.ogrn,
                address: {
                  regionCode: dto.manager.regionCode,
                  value: dto.manager.address,
                },
                soleExecutiveBodies: [
                  {
                    soleExecutiveBodyType: 'PrivatePerson',
                    privatePerson: {
                      fullName: {
                        name: dto.manager?.firstName,
                        surname: dto.manager?.lastName,
                        patronymic: dto.manager?.patronymic,
                      },
                      birthDate: dto.manager.birthDate,
                      inn: dto.manager.innFiz,
                      snils: dto.manager.snilsFiz,
                    },
                  },
                ],
              },
            },
          ];

      const poasData = {
        relationshipType: 'Unified',
        poaUnified: {
          flagFns: false,
          isTransfer: false,
          transferType: 'Never',
          startDate: dto.startDate,
          endDate: dto.endDate,
          internalPoaNumber: dto.internalNumber,
          principals,
          empowerment: {
            isMachineReadable: false,
            isJointPowers: false,
            description: dto.empowerment,
          },
          representatives: [
            {
              representativeType: 'PrivatePerson',
              privatePerson: {
                birthDate: dto.employee.birthDate,
                birthPlace: 'RUS',
                identityDocument: {
                  documentType: '21',
                  numberSeries: dto.employee.passportData,
                  dateOfIssue: dto.employee.issueDate,
                  issuerCode: formatDepartmentCode(dto.employee.departmentCode),
                  issuerName: dto.employee.issuer,
                },
                fullName: {
                  name: dto.employee?.firstName,
                  surname: dto.employee?.lastName,
                  patronymic: dto.employee?.patronymic,
                },
                inn: dto.employee.inn,
                snils: dto.employee.snils,
                position: dto.employee.position,
              },
            },
          ],
        },
      };

      const poasNumber = dto.poaNumber || (await this.createPoasDraft());
      await firstValueFrom(
        this.httpService.put(`/corporate-api/v1/draft-poas/FNS/${poasNumber}`, poasData, {}).pipe(
          catchError((e) => {
            throw new HttpException(e?.response?.data, e?.response?.status);
          }),
        ),
      );
      if (!dto.poaNumber) {
        await this.repo.save({
          id: poasNumber,
          spaceId,
          status: PoaStatus.DRAFT,
          createdAt: new Date(),
          principalPersonId: dto.manager.personId!,
          representativePersonId: dto.employee.id!,
          organizationId: dto.manager.id,
          number: dto.internalNumber,
          dateStart: dto.startDate,
          dateEnd: dto.endDate,
        });
      } else {
        await this.repo.update(dto.poaNumber, {
          principalPersonId: dto.manager.personId!,
          representativePersonId: dto.employee.id!,
          organizationId: dto.manager.id,
          number: dto.internalNumber,
          dateStart: dto.startDate,
          dateEnd: dto.endDate,
        });
      }
      return { success: true };
    } catch (e: any) {
      if (e instanceof HttpException) {
        const response = e.getResponse() as CreatePoasError;
        return {
          success: false,
          errors: Object.values(response.errors).map((errorObject) => errorObject.join('')),
          errorTitle: response.title,
        };
      }
      return { success: false };
    }
  }

  async createPoasDraft() {
    const response = await firstValueFrom(
      this.httpService.post<CreatePoasDraftResponse>(
        `/corporate-api/v1/draft-poas/?relationshipType=Unified`,
        {},
        {},
      ),
    );
    return response.data?.poaNumber;
  }

  async deletePoaDraft(poaId: string) {
    try {
      await firstValueFrom(
        this.httpService.delete(`/corporate-api/v1/draft-poas/FNS/${poaId}`, {}).pipe(
          catchError((e) => {
            throw new HttpException(e?.response?.data, e?.response?.status);
          }),
        ),
      );
      return true;
    } catch {
      return false;
    }
  }

  async sendDraftToSign(poaId: string) {
    const poa = await this.repo.findOne({
      where: { id: poaId },
      relations: {
        principalPerson: true,
      },
    });
    if (!poa) {
      throw new NotFoundException('Доверенность не найдена');
    }

    const result = await this.repo.update(poa.id, { status: PoaStatus.SENT });

    if (!!poa.principalPerson!.email) {
      let text = `Новая доверенность на подписание. Нажмите на ссылку, чтобы перейти:\n`;
      text += `${this.configService.get('FRONTEND_HOST') as string}/hr/poas/sent/${poa.id}`;

      await this.mailService.sendMail({
        to: poa.principalPerson!.email!,
        subject: 'Подпишите доверенность',
        text,
      });
    }

    return result;
  }

  async downloadPoa(poaId: string, format: string) {
    try {
      const response = await firstValueFrom(
        this.httpService
          .get<Buffer>(`/corporate-api/v1/poas/FNS/${poaId}/get-file`, {
            params: {
              registryType: 'FNS',
              poaNumber: poaId,
              format,
            },
            responseType: 'arraybuffer',
          })
          .pipe(
            catchError((e) => {
              throw new HttpException(e?.response?.data, e?.response?.status);
            }),
          ),
      );
      return response.data;
    } catch (e) {
      if (e instanceof HttpException) {
        throw e;
      } else {
        throw new InternalServerErrorException();
      }
    }
  }

  async uploadPoa(poaFile: MemoryStoredFile, signFile?: MemoryStoredFile) {
    const poaXml = poaFile.buffer.toString();
    const parser = new XMLParser({ ignoreAttributes: false });
    const poaObj = parser.parse(poaXml);
    let poaNumber = null;
    let innOrg = null;
    let innRep = null;
    let isOrg = true;
    let address = null;
    try {
      poaNumber = poaObj['Доверенность']['Документ']['Довер']['СвДов']['@_НомДовер'];
      isOrg = poaObj['Доверенность']['Документ']['Довер']['СвДоверит']['@_ТипДоверит'] === '1';
      if (isOrg) {
        innOrg =
          poaObj['Доверенность']['Документ']['Довер']['СвДоверит']['Доверит']['РосОргДовер'][
            'СвРосОрг'
          ]['@_ИННЮЛ'];
        address =
          poaObj['Доверенность']['Документ']['Довер']['СвДоверит']['Доверит']['РосОргДовер'][
            'СвРосОрг'
          ]['АдрРег'];
      } else {
        innOrg =
          poaObj['Доверенность']['Документ']['Довер']['СвДоверит']['Доверит']['ИПДовер']['@_ИННФЛ'];
      }
      innRep =
        poaObj['Доверенность']['Документ']['Довер']['СвУпПред']['Пред']['СведФизЛ']['@_ИННФЛ'];
    } catch {
      throw new HttpException('Некорректный файл', HttpStatus.BAD_REQUEST);
    }
    if (isOrg && !address)
      throw new HttpException('Не указан адрес организации', HttpStatus.BAD_REQUEST);
    const org = await this.orgRepo.findOne({
      where: {
        inn: innOrg,
      },
    });
    if (!org) {
      throw new HttpException('Организация с данным ИНН не найдена', HttpStatus.BAD_REQUEST);
    }
    const repPerson = await this.personRepo.findOne({
      where: {
        inn: innRep,
      },
    });
    if (!repPerson) {
      throw new HttpException('Сотрудник с данным ИНН не найден', HttpStatus.BAD_REQUEST);
    }

    const formData = new FormData();
    formData.append('poaNumber', poaNumber);
    formData.append('files[]', poaFile.buffer);
    formData.append('files[]', signFile?.buffer);

    await firstValueFrom(
      this.httpService
        .post(`/corporate-api/v1/poas/FNS/${poaNumber}/send-poa`, formData, {
          headers: {
            ...formData.getHeaders(),
          },
        })
        .pipe(
          catchError((e) => {
            throw new HttpException(e.response.data?.title, e.response.status);
          }),
        ),
    );
    return true;
  }

  async getPoaXml(spaceId: string, poaId: string) {
    const poa = await this.repo.findOneBy({ spaceId, id: poaId });
    if (!poa) {
      throw new NotFoundException('Доверенность не найдена');
    }

    try {
      const response = await lastValueFrom(
        this.httpService
          .post<Buffer>(`/corporate-api/v1/poas/form-poa`, undefined, {
            params: {
              registryType: 'FNS',
              poaNumber: poa.id,
            },
            responseType: 'arraybuffer',
          })
          .pipe(
            catchError((e) => {
              throw new HttpException(e.response.data?.title, e.response.status);
            }),
          ),
      );
      return response;
    } catch (e) {
      console.error('Ошибка получения xml файла доверенности', e);
      return false;
    }
  }

  async sendToRegistry(spaceId: string, poaId: string, dto: SignPoaDto) {
    const poa = await this.repo.findOneBy({
      spaceId,
      id: poaId,
    });
    if (!poa) throw new NotFoundException('Доверенность не найдена');

    const formData = new FormData();
    const signatureFileName = `poa_${poaId}.sig`;

    formData.append('files', dto.poaFile.buffer, {
      contentType: 'application/xml',
      filename: 'poa.xml',
    });
    formData.append('files', dto.signatureFile.buffer, {
      contentType: 'application/pgp-signature',
      filename: signatureFileName,
    });

    const response = await lastValueFrom(
      this.httpService
        .post(`/corporate-api/v1/poas/fns/${poaId}/send-poa`, formData, {
          headers: formData.getHeaders(),
        })
        .pipe(
          catchError((e) => {
            throw new HttpException(e.response.data, e.response.status);
          }),
        ),
    );

    if (response.status === 200) {
      await this.repo.manager.transaction(async (em) => {
        let signatureFile: FileEntity;
        let xmlFile: FileEntity;

        try {
          signatureFile = await this.filesService.uploadFileAsBuffer(
            dto.signatureFile.buffer,
            signatureFileName,
            'application/pgp-signature',
            em,
          );
        } catch (e) {
          this.logger.error('Ошибка при загрузке файла подписи', e);
          throw new InternalServerErrorException('Не удалось загрузить файл подписи');
        }

        try {
          xmlFile = await this.filesService.uploadFileAsBuffer(
            dto.poaFile.buffer,
            `Доверенность_${poaId}.xml`,
            'application/xml',
            em,
          );
        } catch (e) {
          this.logger.error('Ошибка при загрузке xml файла доверенности', e);
          throw new InternalServerErrorException('Не удалось загрузить xml файл доверенности');
        }

        await em.update(PoaEntity, poaId, {
          status: PoaStatus.PUBLISHED,
          principalSignatureFileId: signatureFile.id,
          xmlFileId: xmlFile.id,
        });
      });
    }

    return response;
  }
}

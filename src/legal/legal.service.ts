import { BadRequestException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { EntityManager } from 'typeorm';
import { create as createXml } from 'xmlbuilder2';

import { ApplicationEntity } from '../domains/applications/entities/application.entity';
import { DocumentEntity } from '../domains/documents/entities/document.entity';
import { NqesSignatureEntity } from '../domains/nqes/entities/nqes-signature.entity';
import { QesEntity } from '../domains/signatures/entities/qes.entity';
import { SesEntity } from '../domains/signatures/entities/ses.entity';
import { StatementEntity } from '../domains/statements/entities/statement.entity';
import { StatementAnswerEntity } from '../domains/statements/entities/statement-answer.entity';
import { StatementRequestEntity } from '../domains/statements/entities/statement-request.entity';
import { UserEntity } from '../domains/users/entities/user.entity';
import { UserRole } from '../domains/users/users.constants';
import { FilesService } from '../files/files.service';
import { formatDate } from '../shared/lib/dates';
import { beautifySnils } from '../shared/lib/person';

import {
  WredcData,
  WredcDataAttachment,
  WredcDataContent,
  WredcDataDocInfo,
  WredcDataEmployeeInfo,
  WredcDataQesSignature,
  WredcDataSesSignature,
  WredcDataSignature,
} from './legal.types';

@Injectable()
export class LegalService {
  constructor(private filesService: FilesService) {}

  private createXml(data: WredcData) {
    return createXml(
      { encoding: 'utf-8' },
      {
        'edoc:wredcData': data,
      },
    ).end({ prettyPrint: true });
  }

  private createWredcDataSignature(
    user: UserEntity,
    sign: SesEntity | QesEntity | NqesSignatureEntity,
  ) {
    const snils = user.person ? user.person.snils : user.hiringCandidate?.snils;
    if (!snils) throw new BadRequestException('Не указан снилс');
    if (sign instanceof SesEntity) {
      return {
        date: formatDate(sign.signedAt, 'YYYY-MM-DD'),
        snils: beautifySnils(snils),
        simple: true,
      } as WredcDataSesSignature;
    } else if (sign instanceof NqesSignatureEntity) {
      return {
        date: formatDate(sign.signedAt, 'YYYY-MM-DD'),
        snils: beautifySnils(snils),
        x509: {
          file: sign.signatureFile!.name,
          size: sign.signatureFile!.size,
        },
      } as WredcDataQesSignature;
    } else {
      const qesSignatureDescription = {
        date: formatDate(sign.signedAt, 'YYYY-MM-DD'),
        snils: beautifySnils(snils),
        x509: {
          file: sign.signatureFile!.name,
          size: sign.signatureFile!.size,
        },
      } as WredcDataQesSignature;

      if (sign.poa?.xmlFile) {
        qesSignatureDescription.powerOfAttorney = {
          file: sign.poa.xmlFile.name,
          size: sign.poa.xmlFile.size,
        };
      }

      return qesSignatureDescription;
    }
  }

  async generateWredcDataXMLAndSave(
    doc: DocumentEntity | ApplicationEntity | StatementEntity,
    em: EntityManager,
    statementPart?: StatementRequestEntity | StatementAnswerEntity,
  ) {
    const isDocument = doc instanceof DocumentEntity;
    const isStatement = doc instanceof StatementEntity;
    const isApplication = doc instanceof ApplicationEntity;
    // Электронный документооборот в сфере трудовых отношений
    // https://mintrud.gov.ru/ministry/programms/trudotn/ekd#format

    // Эталонный пример описания электронного документа, связанного с работой v.1.1;
    //https://mintrud.gov.ru/uploads/editor/7c/3d/%D0%AD%D1%82%D0%B0%D0%BB%D0%BE%D0%BD%D0%BD%D1%8B%D0%B9%20%D0%BF%D1%80%D0%B8%D0%BC%D0%B5%D1%80%20xsd%20%D0%BF%D0%BE%20%D0%B2%D0%B5%D1%80%D1%81%D0%B8%D0%B8%201.1.xml

    const wredcDataAttributes: Omit<WredcData, '@created' | 'content'> = {
      '@xmlns:xsi': 'http://www.w3.org/2001/XMLSchema-instance',
      '@xmlns:xsd': 'http://www.w3.org/2001/XMLSchema',
      '@xmlns:edoc': 'https://mintrud.gov.ru/uploads/editor/0e/45/xml_schema_v.1.1.xsd',
      '@id': randomUUID() as string,
      '@version': '1.1',
    };

    const organization = isDocument ? doc.organization : doc.employee!.organization;
    if (!organization)
      throw new InternalServerErrorException('(generateWredcData) organization is undefined');

    const docTypeName = isDocument
      ? doc.documentType.name + ` № ${doc.number ?? 'б/н'}`
      : isStatement
        ? doc.type?.name + ` № ${doc.number ?? 'б/н'}`
        : doc.applicationType!.name;

    const date = formatDate(
      isStatement
        ? doc.answer && doc.flowCompletedAt
          ? doc.flowCompletedAt
          : doc.requestCreatedAt
        : doc.date,
      'YYYY-MM-DD',
    );
    const docName = isStatement ? `${docTypeName}` : `${docTypeName} от ${date}`;

    const docType = isDocument
      ? doc.documentType.mintrudDocumentType!.code
      : isStatement
        ? doc.type?.mintrudDocumentType?.code
        : doc.applicationType!.mintrudDocumentType!.code;
    if (!docType) throw new InternalServerErrorException('Document type is undefined');

    const file = isDocument ? doc.originalFile : isStatement ? statementPart!.file! : doc.file!;
    const fileName = file.name;
    const fileSize = file.size;

    const attachmentFile = isStatement ? statementPart?.printFormFile : doc.printFormFile!;
    if (!attachmentFile) throw new InternalServerErrorException('Attachment file is undefined');

    const attachment: WredcDataAttachment = {
      '@extention': 'pdf',
      file: 'Печатная_форма.pdf',
      size: attachmentFile?.size,
    };

    const sesSignatures = await em.find(SesEntity, {
      where: {
        documentId: isDocument ? doc.id : undefined,
        applicationId: isApplication ? doc.id : undefined,
        statementId: isStatement ? doc.id : undefined,
      },
      relations: {
        user: { person: { employees: { position: true } }, hiringCandidate: true },
      },
    });
    const qesSignatures = await em.find(QesEntity, {
      where: {
        documentId: isDocument ? doc.id : undefined,
        applicationId: isApplication ? doc.id : undefined,
        statementId: isStatement ? doc.id : undefined,
      },
      relations: {
        user: { person: { employees: { position: true } }, hiringCandidate: true },
        signatureFile: true,
        poa: {
          xmlFile: true,
        },
      },
    });
    const nqesSignatures = await em.find(NqesSignatureEntity, {
      where: {
        documentId: isDocument ? doc.id : undefined,
        applicationId: isApplication ? doc.id : undefined,
        statementId: isStatement ? doc.id : undefined,
      },
      relations: {
        user: { person: { employees: { position: true } }, hiringCandidate: true },
        signatureFile: true,
      },
    });

    const signaturesArray = [...sesSignatures, ...qesSignatures, ...nqesSignatures];

    const managersUsersById: Record<string, UserEntity> = {};
    const managersSignaturesByUserId: Record<string, Array<SesEntity | QesEntity>> = {};

    const usersById: Record<string, UserEntity> = {};
    const signaturesByUserId: Record<
      string,
      Array<SesEntity | QesEntity | NqesSignatureEntity>
    > = {};
    let xmlCreatedDate;

    for (const signature of signaturesArray) {
      const users = signature.user!.role === UserRole.MANAGER ? managersUsersById : usersById;
      const signatures =
        signature.user!.role === UserRole.MANAGER ? managersSignaturesByUserId : signaturesByUserId;

      if (signature.userId in signatures) {
        signatures[signature.userId].push(signature);
      } else {
        signatures[signature.userId] = [signature];
      }

      if (!(signature.userId in users)) {
        users[signature.userId] = signature.user!;
      }

      if (!xmlCreatedDate) {
        xmlCreatedDate = signature.signedAt;
      }

      if (xmlCreatedDate < signature.signedAt) {
        xmlCreatedDate = signature.signedAt;
      }
    }

    const signature: WredcDataSignature[] = Object.keys(managersSignaturesByUserId)
      .map((userId) => {
        const user = managersUsersById[userId];
        return managersSignaturesByUserId[userId].map((sign) =>
          this.createWredcDataSignature(user, sign),
        );
      })
      .flat();

    const employeeinfo: WredcDataEmployeeInfo[] = Object.keys(signaturesByUserId).map((userId) => {
      const user = usersById[userId];
      const signature = signaturesByUserId[userId].map((sign) =>
        this.createWredcDataSignature(usersById[userId], sign),
      );

      if (user.hiringCandidate) {
        return {
          lastnameinfo: user.hiringCandidate!.lastName,
          firstnameinfo: user.hiringCandidate!.firstName,
          patronymicInfo: user.hiringCandidate!.patronymic ?? undefined,
          jobtitle: undefined,
          signature,
        } as WredcDataEmployeeInfo;
      }
      const positions = user.person!.employees!.map((e) => e.position!).filter(Boolean);

      return {
        lastnameinfo: user.person!.lastName,
        firstnameinfo: user.person!.firstName,
        patronymicInfo: user.person!.patronymic ?? undefined,
        jobtitle: positions.length ? positions[0].name : undefined,
        signature,
      } as WredcDataEmployeeInfo;
    });

    const docinfo: WredcDataDocInfo = {
      docName,
      docNumber: isDocument && doc.number ? doc.number : undefined,
      date,
      docType,
      file: fileName,
      size: fileSize,
      attachment,
      signature,
      employeeinfo,
    };

    const content: WredcDataContent = {
      employername: organization.shortName,
      innemployer: organization.inn,
      ogrn: organization.ogrn,
      kpp: organization?.kpp ?? undefined,
      docinfo,
    };

    const obj: WredcData = {
      ...wredcDataAttributes,
      '@created': formatDate(xmlCreatedDate ?? new Date(), 'YYYY-MM-DD'),
      content,
    };

    const xmlString = this.createXml(obj);
    const xmlFile = await this.filesService.uploadFileAsBuffer(
      Buffer.from(xmlString),
      'wredc_data.xml',
      'application/xml',
      em,
    );

    if (isStatement) {
      if (statementPart) {
        statementPart.wredcDataFileId = xmlFile.id;
        await em.save(statementPart);
      }
    } else {
      doc.wredcDataFileId = xmlFile.id;
      await em.save(doc);
    }
  }
}

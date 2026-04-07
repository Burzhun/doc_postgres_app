import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import { InjectEntityManager } from '@nestjs/typeorm';
import * as fs from 'fs';
import { compile } from 'handlebars';
import { randomUUID } from 'node:crypto';
import { resolve } from 'path';
import { PDFDocument } from 'pdf-lib';
import puppeteer from 'puppeteer';
import { lastValueFrom } from 'rxjs';
import { EntityManager } from 'typeorm';

import { ApplicationEntity } from '../domains/applications/entities/application.entity';
import { DocumentEntity } from '../domains/documents/entities/document.entity';
import { NqesSignatureEntity } from '../domains/nqes/entities/nqes-signature.entity';
import { ReviewEntity } from '../domains/reviews/entities/review.entity';
import { typeToParticipantField } from '../domains/routes/routes.service';
import { StageActionType } from '../domains/routes-templates/entities/stage-template.entity';
import { QesEntity } from '../domains/signatures/entities/qes.entity';
import { SesEntity } from '../domains/signatures/entities/ses.entity';
import { StatementEntity } from '../domains/statements/entities/statement.entity';
import { FileEntity } from '../files/entities/file.entity';
import { FilesService } from '../files/files.service';
import { CONVERTER_SERVICE } from '../shared/constants/services';
import { formatDatetimeWithTimezone } from '../shared/lib/dates';
import { isDocumentEntity, isStatementEntity } from '../shared/lib/typeguards';
import { getStageName } from '../shared/lib/utils';

@Injectable()
export class PdfService {
  private readonly logger = new Logger(PdfService.name);
  twPath: string;
  fontsPath: string;

  constructor(
    private readonly filesService: FilesService,
    private readonly configService: ConfigService,
    @InjectEntityManager() private readonly entityManager: EntityManager,
    @Inject(CONVERTER_SERVICE) private readonly converterService: ClientProxy,
  ) {
    this.twPath = resolve(__dirname, 'templates', 'tw.js');
    this.fontsPath = resolve(__dirname, 'templates', 'fonts.css');
  }

  async generatePdf(templateFileName: string, data: Record<string, any> = {}) {
    const filePath = resolve(__dirname, 'templates', templateFileName);

    const templateFile = fs.readFileSync(filePath, 'utf-8');
    const template = compile(templateFile);
    const html = template(data);

    const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080 });
    await page.setContent(html, { waitUntil: 'networkidle0' });
    await page.addStyleTag({ path: this.fontsPath });
    await page.addScriptTag({ path: this.twPath });
    await page.emulateMediaType('screen');

    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
    });
    await browser.close();

    return pdf;
  }

  async convertToPdfAByBuffer(buf: Buffer) {
    const convertedFile = await lastValueFrom(
      this.converterService.send<{
        base64: string;
      } | null>('convert-to-pdfa-base64', {
        base64: buf.toString('base64'),
      }),
    );

    if (!convertedFile) {
      this.logger.error('Ошибка конвертации в PDF/A-1a');
      throw new Error('Ошибка конвертации в PDF/A-1a');
    }

    return Buffer.from(convertedFile.base64, 'base64');
  }

  async convertToPdfAByFileId(id: string, em?: EntityManager) {
    const manager = em ?? this.entityManager;

    const originalFileRaw = await manager.findOneBy(FileEntity, { id });
    if (!originalFileRaw) throw new NotFoundException('Файл не найден');

    const convertedFile: { id: string; filename: string; size: number } | null =
      await lastValueFrom(
        this.converterService.send<{
          filename: string;
          size: number;
          id: string;
        } | null>('convert-to-pdfa', {
          fileId: id,
          filename: originalFileRaw.name,
        }),
      );

    if (!convertedFile) {
      this.logger.error('Ошибка конвертации в PDF/A-1a');
      throw new Error('Ошибка конвертации в PDF/A-1a');
    }

    return await manager.save(
      manager.create(FileEntity, {
        id: convertedFile.id,
        name: convertedFile.filename,
        size: convertedFile.size,
      }),
    );
  }

  async generateProtocolPdf(document: DocumentEntity | ApplicationEntity, isDocument = false) {
    const stages = document?.route?.stages ?? [];
    const stagesData = [];
    const documentCreator = isDocumentEntity(document)
      ? document.creator
      : document.employee?.person;
    if (isDocumentEntity(document) && document.flowStartedAt) {
      stagesData.push({
        completedAt: formatDatetimeWithTimezone(document.flowStartedAt),
        name: `${documentCreator?.lastName} ${documentCreator?.firstName} ${documentCreator?.patronymic || ''}`,
        actionType: 'Документ отправлен на подписание',
      });
    } else {
      stagesData.push({
        completedAt: formatDatetimeWithTimezone(document.createdAt),
        name: `${documentCreator?.lastName} ${documentCreator?.firstName} ${documentCreator?.patronymic || ''}`,
        actionType: 'Заявление создано',
      });
    }
    let rejectStage = null;
    let skipCheck = false;
    stages.forEach((stage) => {
      if (skipCheck) return;
      const stageField = typeToParticipantField[stage.actionType];
      skipCheck = true;
      stage.participants.forEach((p) => {
        const completedAt = p[stageField];
        if (!completedAt && !p.rejectedAt) return;
        skipCheck = false;
        const person = p.user?.person;
        const name = `${person?.lastName} ${person?.firstName} ${person?.patronymic || ''}`;
        let actionType = getStageName(stage.actionType, p.signingType, isDocument);
        if (p.rejectedAt) {
          actionType = isDocument
            ? 'Документ отклонен по причине:'
            : 'Заявление отклонено по причине:';
          rejectStage = {
            completedAt: formatDatetimeWithTimezone(p.rejectedAt),
            name,
            actionType: `${actionType} ${document.rejectReason}`,
          };
        } else {
          stagesData.push({
            completedAt: formatDatetimeWithTimezone(completedAt || ''),
            name: name,
            actionType,
          });
        }
      });
    });
    if (rejectStage) stagesData.push(rejectStage);
    if (isDocument && document.flowCompletedAt) {
      const reviews = await this.entityManager.find(ReviewEntity, {
        where: {
          documentId: document.id,
        },
        relations: {
          user: {
            person: true,
          },
          sesSignature: true,
        },
        order: {
          sesSignature: {
            signedAt: 'ASC',
          },
        },
      });
      const actionType = getStageName(StageActionType.REVIEW, null, true);
      reviews.forEach((review) => {
        const person = review.user?.person;
        const name = `${person?.lastName} ${person?.firstName} ${person?.patronymic || ''}`;
        stagesData.push({
          completedAt: formatDatetimeWithTimezone(review.sesSignature?.signedAt || ''),
          name: name,
          actionType,
        });
      });
    }
    const documentType = isDocument ? 'Документ' : 'Заявление';
    const docName =
      'applicationType' in document
        ? document.applicationType?.name
        : (document as DocumentEntity).documentType?.name;
    const pdf = await this.generatePdf('protocol_list.hbs', {
      type: 'документа',
      docName,
      documentType,
      createDate: formatDatetimeWithTimezone(document.createdAt),
      // date: docDate,
      generateDate: formatDatetimeWithTimezone(new Date()),
      stages: stagesData,
      id: (isDocument ? 'документа: ' : 'заявления: ') + document.id,
    });
    const filename = `Протокол_КЭДО.pdf`;
    return { body: pdf, filename };
  }

  async generateSignaturesFile(
    document: DocumentEntity | ApplicationEntity | StatementEntity,
    signatures: (QesEntity | SesEntity | NqesSignatureEntity)[],
  ) {
    const signaturesData: { name: string; certificateLines: string[]; completedAt: string }[] = [];
    signatures.forEach((signature) => {
      let certificateData = [];
      if (signature instanceof QesEntity) {
        certificateData = [
          `УКЭП, выдан ${signature.issuer}`,
          signature.thumbprint,
          `c ${formatDatetimeWithTimezone(signature.validFrom)}`,
          `по ${formatDatetimeWithTimezone(signature.validTo)}`,
        ];
      } else if (signature instanceof NqesSignatureEntity) {
        certificateData = [
          `УНЭП, выдан АО "КАЛУГА АСТРАЛ"`,
          signature.thumbprint,
          `c ${formatDatetimeWithTimezone(signature.validFrom)}`,
          `по ${formatDatetimeWithTimezone(signature.validTo)}`,
        ];
      } else {
        certificateData = ['ПЭП Эффектум КЭДО', signature.id];
      }

      const person =
        signature instanceof QesEntity || !signature.hiringCandidate
          ? signature.person
          : signature.hiringCandidate;
      const name =
        'subject' in signature
          ? signature.subject
          : `${person?.lastName} ${person?.firstName} ${person?.patronymic || ''}`;

      signaturesData.push({
        name,
        certificateLines: certificateData,
        completedAt: formatDatetimeWithTimezone(signature.signedAt),
      });
    });
    const pdf = await this.generatePdf('signatures_list.hbs', {
      signatures: signaturesData,
      title: isDocumentEntity(document)
        ? `Документ ${document.id} подписан в системе Эффектум КЭДО`
        : `Заявление ${document.id} подписано в системе Эффектум КЭДО`,
    });
    return pdf;
  }

  async appendPdfFile(mainFileData: Uint8Array, attachedFileData: Uint8Array) {
    const mainFile = await PDFDocument.load(mainFileData);
    const attachedFile = await PDFDocument.load(attachedFileData);

    const pagesArray = await mainFile.copyPages(attachedFile, attachedFile.getPageIndices());

    for (const page of pagesArray) {
      mainFile.addPage(page);
    }
    return await mainFile.save();
  }

  async updateSignaturesPage(
    document: DocumentEntity | ApplicationEntity | StatementEntity,
    signatures: (QesEntity | SesEntity | NqesSignatureEntity)[],
  ) {
    const originalFileId = isDocumentEntity(document)
      ? document.originalFileId
      : isStatementEntity(document)
        ? document.request?.fileId || ''
        : document.fileId;
    const originalFileData = await this.filesService.getFileById(originalFileId);
    const originalFileFileBytesArray = await originalFileData.body.transformToByteArray();
    const originalFile = await PDFDocument.load(originalFileFileBytesArray);

    let printFormFile: PDFDocument;
    let printFileId: string = isStatementEntity(document)
      ? document.answer?.printFormFileId || document.request?.printFormFileId
      : document.printFormFileId;

    const isNewFile = originalFileId === printFileId;
    if (isNewFile) {
      printFormFile = await PDFDocument.load(originalFileFileBytesArray);
      printFileId = randomUUID() as string;
    } else {
      const printFormFileData = await this.filesService.getFileById(printFileId);
      printFormFile = await PDFDocument.load(await printFormFileData.body.transformToByteArray());
      const pagesCount = originalFile.getPageCount();
      if (pagesCount < printFormFile.getPageCount()) {
        printFormFile.removePage(pagesCount);
      }
    }
    const newSignaturesFile = await this.generateSignaturesFile(document, signatures);
    const newPrintFile = await this.appendPdfFile(await printFormFile.save(), newSignaturesFile);
    await this.filesService.updateS3File(
      printFileId,
      'Печатная_форма.pdf',
      newPrintFile,
      originalFileData.contentType || '',
      !isNewFile,
    );

    return printFileId;
  }
}

import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { LegalService } from '../../legal/legal.service';
import { isDocumentEntity, isStatementEntity } from '../../shared/lib/typeguards';
import { ApplicationEntity } from '../applications/entities/application.entity';
import { DocumentEntity } from '../documents/entities/document.entity';
import { PoaEntity } from '../poas/entities/poa.entity';
import { StatementEntity } from '../statements/entities/statement.entity';
import { StatementAnswerEntity } from '../statements/entities/statement-answer.entity';
import { UserEntity } from '../users/entities/user.entity';

import { SignQesDto } from './dto/sign-qes.dto';
import { QesEntity } from './entities/qes.entity';

type SignQesDocument = SignQesDto & { document: DocumentEntity; user: UserEntity };
type SignQesApplication = SignQesDto & { application: ApplicationEntity; user: UserEntity };
type SignQesStatement = SignQesDto & {
  statement: StatementEntity;
  answer: StatementAnswerEntity;
  user: UserEntity;
};

@Injectable()
export class QesService {
  constructor(
    private legalService: LegalService,
    @InjectRepository(QesEntity) private repo: Repository<QesEntity>,
  ) {}

  async signDocument(dto: SignQesDocument, em: EntityManager) {
    if (!dto.user.personId) throw new BadRequestException('user.personId not defined');

    let poa: PoaEntity | null = null;

    if (dto.poaId) {
      poa = await em.findOneBy(PoaEntity, { id: dto.poaId });
      if (!poa || !poa.xmlFileId) {
        throw new BadRequestException('Не найден xml файл доверенности');
      }
    }

    const signature = await em.save(
      em.create(QesEntity, {
        userId: dto.user.id,
        personId: dto.user.personId,
        thumbprint: dto.thumbprint,
        documentId: dto.document.id,
        issuer: dto.issuer,
        subject: dto.subject,
        validFrom: dto.validFrom,
        validTo: dto.validTo,
        signedFileId: dto.signedFileId,
        signatureFileId: dto.signatureFileId,
        signedAt: dto.signedAt,
        poaId: poa ? poa.id! : null,
      }),
    );

    await this.legalService.generateWredcDataXMLAndSave(dto.document, em);

    return signature;
  }

  async signApplication(dto: SignQesApplication, em: EntityManager) {
    if (!dto.user.personId) throw new BadRequestException('user.personId not defined');
    let poa: PoaEntity | null = null;

    if (dto.poaId) {
      poa = await em.findOneBy(PoaEntity, { id: dto.poaId });
      if (!poa || !poa.xmlFileId) {
        throw new BadRequestException('Не найден xml файл доверенности');
      }
    }

    const signature = em.save(
      em.create(QesEntity, {
        userId: dto.user.id,
        personId: dto.user.personId,
        thumbprint: dto.thumbprint,
        applicationId: dto.application.id,
        issuer: dto.issuer,
        subject: dto.subject,
        validFrom: dto.validFrom,
        validTo: dto.validTo,
        signedFileId: dto.signedFileId,
        signatureFileId: dto.signatureFileId,
        signedAt: dto.signedAt,
        poaId: poa ? poa.id! : null,
      }),
    );

    await this.legalService.generateWredcDataXMLAndSave(dto.application, em);

    return signature;
  }

  async signStatement(dto: SignQesStatement, em: EntityManager) {
    if (!dto.user.personId) throw new BadRequestException('user.personId not defined');
    let poa: PoaEntity | null = null;

    if (dto.poaId) {
      poa = await em.findOneBy(PoaEntity, { id: dto.poaId });
      if (!poa || !poa.xmlFileId) {
        throw new BadRequestException('Не найден xml файл доверенности');
      }
    }

    const signature = em.save(
      em.create(QesEntity, {
        userId: dto.user.id,
        personId: dto.user.personId,
        thumbprint: dto.thumbprint,
        statementId: dto.statement.id,
        issuer: dto.issuer,
        subject: dto.subject,
        validFrom: dto.validFrom,
        validTo: dto.validTo,
        signedFileId: dto.signedFileId,
        signatureFileId: dto.signatureFileId,
        signedAt: dto.signedAt,
        poaId: poa ? poa.id! : null,
      }),
    );

    await this.legalService.generateWredcDataXMLAndSave(dto.statement, em, dto.answer);

    return signature;
  }

  async findByDocumentId(documentId: string) {
    return this.repo.find({
      where: { documentId },
      relations: { poa: true },
    });
  }

  async findByApplicationId(applicationId: string) {
    return this.repo.find({
      where: { applicationId },
      relations: { poa: true },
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
    return em.find(QesEntity, {
      where: whereCondition,
      relations: { person: true },
      order: { signedAt: 'ASC' },
    });
  }
}

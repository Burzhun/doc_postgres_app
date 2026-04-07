import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as CryptoJS from 'crypto-js';
import { EntityManager, Repository } from 'typeorm';

import { LegalService } from '../../legal/legal.service';
import { isDocumentEntity } from '../../shared/lib/typeguards';
import { ApplicationEntity } from '../applications/entities/application.entity';
import { DocumentEntity } from '../documents/entities/document.entity';
import { HiringProcessRegulationEntity } from '../hiring/process/entities/hiring-process-regulation.entity';
import { UserEntity } from '../users/entities/user.entity';

import { SesEntity } from './entities/ses.entity';

@Injectable()
export class SesService {
  secretKey: string;

  constructor(
    @InjectRepository(SesEntity) private repo: Repository<SesEntity>,
    private configService: ConfigService,
    private legalService: LegalService,
  ) {
    this.secretKey = configService.get<string>('SES_SECRET_KEY')!;
  }

  generateSignature(data: string) {
    return CryptoJS.HmacSHA256(data, this.secretKey).toString();
  }

  async signDocument(document: DocumentEntity, user: UserEntity, em: EntityManager) {
    if (!user.personId && !user.hiringCandidateId) {
      throw new BadRequestException('personId and hiringCandidateId not defined');
    }
    const personId = user.personId || user.hiringCandidateId;

    const hash = this.generateSignature(
      `${user.id}:${personId}:document:${document.id}:${document.originalFileId}`,
    );

    const signature = await em.save(
      em.create(SesEntity, {
        userId: user.id,
        personId: user.personId,
        hiringCandidateId: user.hiringCandidateId,
        documentId: document.id,
        signedFileId: document.originalFileId,
        signature: hash,
        signedAt: new Date(),
      }),
    );

    await this.legalService.generateWredcDataXMLAndSave(document, em);

    return signature;
  }

  async signApplication(application: ApplicationEntity, user: UserEntity, em: EntityManager) {
    if (!user.personId) throw new BadRequestException('personId not defined');

    const hash = this.generateSignature(
      `${user.id}:${user.personId}:application:${application.id}:${application.fileId}`,
    );

    const signature = await em.save(
      em.create(SesEntity, {
        userId: user.id,
        personId: user.personId,
        applicationId: application.id,
        signedFileId: application.fileId,
        signature: hash,
        signedAt: new Date(),
      }),
    );

    await this.legalService.generateWredcDataXMLAndSave(application, em);

    return signature;
  }

  async getSignatureByHash(hash: string) {
    return this.repo.findOneBy({ signature: hash });
  }

  async getSignatures(document: ApplicationEntity | DocumentEntity, em: EntityManager) {
    const whereCondition = isDocumentEntity(document)
      ? { documentId: document.id }
      : { applicationId: document.id };
    return await em.find(SesEntity, {
      where: whereCondition,
      relations: { person: true, hiringCandidate: true },
      order: { signedAt: 'ASC' },
    });
  }

  async signHiringProcessDocument(
    regulation: HiringProcessRegulationEntity,
    user: UserEntity,
    em: EntityManager,
  ) {
    const hash = this.generateSignature(
      `${user.id}:${regulation.hiringProcess.candidateId}:document:${regulation.documentId}:${regulation.document.originalFileId}`,
    );

    const signature = await em.save(
      em.create(SesEntity, {
        userId: user.id,
        signedFileId: regulation.document?.originalFileId,
        signature: hash,
        signedAt: new Date(),
      }),
    );

    return signature;
  }
}

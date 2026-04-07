import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import { DocumentEntity, DocumentStatus } from '../../documents/entities/document.entity';
import { HiringRegulationsListErrors } from '../hiring.constants';

import { HiringRegulationsListDto } from './dto/hiring-regulations-list.dto';
import { HiringRegulationsListEntity } from './entities/hiring-regulations-list.entity';

@Injectable()
export class HiringRegulationsListService {
  constructor(
    @InjectRepository(HiringRegulationsListEntity)
    private repo: Repository<HiringRegulationsListEntity>,

    @InjectRepository(DocumentEntity)
    private documentsRepo: Repository<DocumentEntity>,
  ) {}

  async findAll(spaceId: string) {
    const types = await this.repo.find({
      where: { spaceId },
      relations: { documents: true },
    });
    return types;
  }

  findById(id: string) {
    return this.repo.findOne({
      where: { id },
      relations: { documents: true },
    });
  }

  async checkDocuments(ids: string[]) {
    const documents = await this.documentsRepo.find({
      where: {
        id: In(ids),
      },
      select: {
        id: true,
        status: true,
      },
    });
    const documentIds = documents.map((t) => t.id);
    const notFoundIds = ids.filter((id) => !documentIds.includes(id));
    if (notFoundIds.length) {
      throw new BadRequestException(
        HiringRegulationsListErrors.DOCUMENTS_NOT_FOUND.replace('{ids}', notFoundIds.join(',')),
      );
    }
    const uncompletedDocuments = documents.filter((doc) => doc.status !== DocumentStatus.COMPLETED);
    if (uncompletedDocuments.length) {
      const ids = uncompletedDocuments.map((t) => t.id);
      throw new BadRequestException(
        HiringRegulationsListErrors.DOCUMENTS_NOT_COMPLETED.replace('{ids}', ids.join(',')),
      );
    }
    const repeatedIds = ids.find((id, i) => ids.findIndex((t) => t === id) < i);
    if (repeatedIds) {
      throw new BadRequestException(HiringRegulationsListErrors.DOCUMENTS_REPEATED);
    }
    return documents;
  }

  async create(spaceId: string, dto: HiringRegulationsListDto) {
    const documents = await this.checkDocuments(dto.documentIds);
    const newHiringDocumentsList = this.repo.create({
      spaceId,
      name: dto.name,
      description: dto.description,
      documents,
    });
    const saved = await this.repo.save(newHiringDocumentsList);
    return this.findById(saved.id);
  }

  async update(id: string, dto: HiringRegulationsListDto) {
    const hiringList = await this.findById(id);
    if (!hiringList) {
      throw new NotFoundException(HiringRegulationsListErrors.NOT_FOUND);
    }
    const documents = await this.checkDocuments(dto.documentIds);
    const newList = this.repo.merge(hiringList, {
      name: dto.name,
      description: dto.description,
    });
    newList.documents = documents;

    const result = await this.repo.save(newList);

    return result;
  }

  async delete(id: string) {
    const hiringList = await this.findById(id);
    if (!hiringList) {
      throw new NotFoundException(HiringRegulationsListErrors.NOT_FOUND);
    }

    await this.repo.delete(hiringList.id);
  }
}

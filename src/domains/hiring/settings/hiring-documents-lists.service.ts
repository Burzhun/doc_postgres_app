import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import { PersonalDocumentTypeEntity } from '../../personal-documents-types/entities/personal-documents-type.entity';
import { HiringDocumentsListErrors } from '../hiring.constants';

import { HiringDocumentsListDto } from './dto/hiring-documents-list.dto';
import { HiringDocumentsListEntity } from './entities/hiring-documents-list.entity';

@Injectable()
export class HiringDocumentsListService {
  constructor(
    @InjectRepository(HiringDocumentsListEntity)
    private repo: Repository<HiringDocumentsListEntity>,

    @InjectRepository(PersonalDocumentTypeEntity)
    private documentTypesRepo: Repository<PersonalDocumentTypeEntity>,
  ) {}

  async findAll(spaceId: string) {
    const types = await this.repo.find({
      where: { spaceId },
      relations: { personalDocumentTypes: true },
    });
    return types;
  }

  findById(id: string) {
    return this.repo.findOne({
      where: { id },
      relations: { personalDocumentTypes: true },
    });
  }

  async checkDocumentTypes(ids: string[]) {
    const personalDocumentTypes = await this.documentTypesRepo.find({
      where: {
        id: In(ids),
      },
      select: {
        id: true,
      },
    });
    const personalDocumentTypesIds = personalDocumentTypes.map((t) => t.id);
    const notFoundIds = ids.filter((id) => !personalDocumentTypesIds.includes(id));
    if (notFoundIds.length) {
      throw new BadRequestException(
        HiringDocumentsListErrors.DOCUMENT_TYPES_NOT_FOUND.replace('{ids}', notFoundIds.join(',')),
      );
    }
    const repeatedIds = ids.find((id, i) => ids.findIndex((t) => t === id) < i);
    if (repeatedIds) {
      throw new BadRequestException(HiringDocumentsListErrors.DOCUMENTS_REPEATED);
    }
    return personalDocumentTypes;
  }

  async create(spaceId: string, dto: HiringDocumentsListDto) {
    const personalDocumentTypes = await this.checkDocumentTypes(dto.personalDocumentTypeIds);
    const newHiringDocumentsList = this.repo.create({
      spaceId,
      name: dto.name,
      description: dto.description,
      personalDocumentTypes: personalDocumentTypes,
    });
    const saved = await this.repo.save(newHiringDocumentsList);
    return this.findById(saved.id);
  }

  async update(id: string, dto: HiringDocumentsListDto) {
    const hiringList = await this.findById(id);
    if (!hiringList) {
      throw new NotFoundException(HiringDocumentsListErrors.NOT_FOUND);
    }
    const personalDocumentTypes = await this.checkDocumentTypes(dto.personalDocumentTypeIds);
    const newList = this.repo.merge(hiringList, {
      name: dto.name,
      description: dto.description,
    });
    newList.personalDocumentTypes = personalDocumentTypes;

    const result = await this.repo.save(newList);

    return result;
  }

  async delete(id: string) {
    const hiringList = await this.findById(id);
    if (!hiringList) {
      throw new NotFoundException(HiringDocumentsListErrors.NOT_FOUND);
    }

    await this.repo.delete(hiringList.id);
  }
}

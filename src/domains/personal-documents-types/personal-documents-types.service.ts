import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { CreatePersonalDocumentTypeDto } from './dto/personal-documents-type.dto';
import {
  PersonalDocumentType,
  PersonalDocumentTypeEntity,
} from './entities/personal-documents-type.entity';
import { PersonalDocumentsTypesErrors } from './personal-documents-types.constants';

@Injectable()
export class PersonalDocumentsTypesService {
  constructor(
    @InjectRepository(PersonalDocumentTypeEntity)
    private repo: Repository<PersonalDocumentTypeEntity>,
  ) {}

  async findAll(spaceId: string) {
    const types = await this.repo.findBy({
      spaceId,
    });
    return types;
  }

  async create(spaceId: string, dto: CreatePersonalDocumentTypeDto) {
    const typeExists = await this.repo.existsBy({
      customName: dto.customName,
      spaceId,
    });
    if (typeExists) throw new BadRequestException(PersonalDocumentsTypesErrors.TYPE_EXISTS);
    const newType = this.repo.create({
      customName: dto.customName,
      code: PersonalDocumentType.CUSTOM,
      spaceId,
    });
    const created = await this.repo.save(newType);
    return created;
  }

  async delete(spaceId: string, id: string) {
    const documentType = await this.repo.findOneBy({
      id,
      spaceId,
    });
    if (!documentType) throw new BadRequestException(PersonalDocumentsTypesErrors.NOT_FOUND);
    if (documentType.code !== PersonalDocumentType.CUSTOM)
      throw new BadRequestException(PersonalDocumentsTypesErrors.DELETE_NOT_ALLOWED);
    // TODO: реализовать проверку, не участвует ли в активных процессах трудоустройства
    await this.repo.delete({
      id,
      spaceId,
    });
  }
}

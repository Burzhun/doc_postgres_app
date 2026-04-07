import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { MintrudDocumentTypeEntity } from '../mintrud-documents-types/entities/mintrud-document-type.entity';
import { MintrudDocumentTypeResponse } from '../mintrud-documents-types/responses/mintrud-document-type.response';

import { CreateDocumentTypeDto } from './dto/create-document-type.dto';
import { UpdateDocumentTypeDto } from './dto/update-document-type.dto';
import { DocumentTypeEntity } from './entities/document-type.entity';
import { DocumentsTypesErrors } from './documents-types.constants';

@Injectable()
export class DocumentsTypesService {
  constructor(
    @InjectRepository(DocumentTypeEntity) private repo: Repository<DocumentTypeEntity>,
    @InjectRepository(MintrudDocumentTypeEntity)
    private mintrudDocsTypesRepo: Repository<MintrudDocumentTypeResponse>,
  ) {}

  findBySpaceId(spaceId: string) {
    return this.repo.find({
      where: { spaceId },
      relations: { mintrudDocumentType: true },
      order: {
        mintrudDocumentType: {
          code: 'asc',
        },
        name: 'asc',
      },
    });
  }

  async create(spaceId: string, dto: CreateDocumentTypeDto) {
    const mintrudDocType = await this.mintrudDocsTypesRepo.findOneBy({
      id: dto.mintrudDocumentTypeId,
    });
    if (!mintrudDocType) {
      throw new BadRequestException(DocumentsTypesErrors.MINTRUD_TYPE_NOT_FOUND);
    }

    const result = await this.repo.save(this.repo.create({ ...dto, spaceId }));
    result.mintrudDocumentType = (await this.mintrudDocsTypesRepo.findOneBy({
      id: result.mintrudDocumentTypeId,
    })) as MintrudDocumentTypeEntity;

    return result;
  }

  async update(spaceId: string, id: string, dto: UpdateDocumentTypeDto) {
    const docType = await this.repo.findOneBy({ id, spaceId });
    if (!docType) throw new NotFoundException(DocumentsTypesErrors.NOT_FOUND);

    if (dto.mintrudDocumentTypeId) {
      const isExists = await this.mintrudDocsTypesRepo.existsBy({ id: dto.mintrudDocumentTypeId });
      if (!isExists) throw new BadRequestException(DocumentsTypesErrors.MINTRUD_TYPE_NOT_FOUND);
    }

    const result = await this.repo.save(this.repo.merge(docType, dto));
    result.mintrudDocumentType = (await this.mintrudDocsTypesRepo.findOneBy({
      id: result.mintrudDocumentTypeId,
    })) as MintrudDocumentTypeEntity;

    return result;
  }

  async delete(spaceId: string, id: string) {
    const documentType = await this.repo.findOne({
      where: {
        spaceId,
        id,
      },
      relations: {
        documents: true,
      },
    });
    if (!documentType) throw new BadRequestException(DocumentsTypesErrors.NOT_FOUND);
    if (documentType.deletedAt) throw new BadRequestException(DocumentsTypesErrors.ALREADY_DELETED);

    if (documentType.documents?.length)
      throw new BadRequestException(DocumentsTypesErrors.HAS_DOCUMENTS);

    const result = await this.repo.softDelete(documentType.id);
    if (!result.affected) throw new BadRequestException(DocumentsTypesErrors.DELETE_FAILED);
  }
}

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { MintrudDocumentTypeEntity } from './entities/mintrud-document-type.entity';

@Injectable()
export class MintrudDocumentsTypesService {
  constructor(
    @InjectRepository(MintrudDocumentTypeEntity)
    private repo: Repository<MintrudDocumentTypeEntity>,
  ) {}

  findAll() {
    return this.repo.find();
  }
}

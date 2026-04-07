import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { MintrudDocumentTypeEntity } from '../mintrud-documents-types/entities/mintrud-document-type.entity';

import { DocumentTypeEntity } from './entities/document-type.entity';
import { DocumentsTypesController } from './documents-types.controller';
import { DocumentsTypesService } from './documents-types.service';

@Module({
  imports: [TypeOrmModule.forFeature([DocumentTypeEntity, MintrudDocumentTypeEntity])],
  providers: [DocumentsTypesService],
  controllers: [DocumentsTypesController],
  exports: [DocumentsTypesService],
})
export class DocumentsTypesModule {}

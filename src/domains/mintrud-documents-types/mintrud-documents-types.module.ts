import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { MintrudDocumentTypeEntity } from './entities/mintrud-document-type.entity';
import { MintrudDocumentsTypesController } from './mintrud-documents-types.controller';
import { MintrudDocumentsTypesService } from './mintrud-documents-types.service';

@Module({
  imports: [TypeOrmModule.forFeature([MintrudDocumentTypeEntity])],
  providers: [MintrudDocumentsTypesService],
  controllers: [MintrudDocumentsTypesController],
})
export class MintrudDocumentsTypesModule {}

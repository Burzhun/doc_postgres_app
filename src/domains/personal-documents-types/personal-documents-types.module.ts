import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { PersonalDocumentTypeEntity } from './entities/personal-documents-type.entity';
import { PersonalDocumentsTypesController } from './personal-documents-types.controller';
import { PersonalDocumentsTypesService } from './personal-documents-types.service';

@Module({
  imports: [TypeOrmModule.forFeature([PersonalDocumentTypeEntity])],
  providers: [PersonalDocumentsTypesService],
  controllers: [PersonalDocumentsTypesController],
})
export class PersonalDocumentsTypesModule {}

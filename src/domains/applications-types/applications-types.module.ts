import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { FileEntity } from '../../files/entities/file.entity';
import { TemplaterModule } from '../../templater/templater.module';
import { MintrudDocumentTypeEntity } from '../mintrud-documents-types/entities/mintrud-document-type.entity';

import { ApplicationTypeEntity } from './entities/application-type.entity';
import { ApplicationTypeOrganizationEntity } from './entities/application-type-organization.entity';
import { ApplicationsTypesController } from './applications-types.controller';
import { ApplicationsTypesService } from './applications-types.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ApplicationTypeEntity,
      ApplicationTypeOrganizationEntity,
      MintrudDocumentTypeEntity,
      FileEntity,
    ]),
    TemplaterModule,
  ],
  controllers: [ApplicationsTypesController],
  providers: [ApplicationsTypesService],
})
export class ApplicationsTypesModule {}

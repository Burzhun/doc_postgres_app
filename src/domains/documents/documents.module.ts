import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TemplaterModule } from 'src/templater/templater.module';

import { FileEntity } from '../../files/entities/file.entity';
import { FilesModule } from '../../files/files.module';
import { PdfModule } from '../../pdf/pdf.module';
import { CommentsModule } from '../comments/comments.module';
import { NqesModule } from '../nqes/nqes.module';
import { OrganizationEntity } from '../organizations/entities/organization.entity';
import { RelationsModule } from '../relations/relations.module';
import { ReviewsModule } from '../reviews/review.module';
import { RoutesModule } from '../routes/routes.module';
import { SignaturesModule } from '../signatures/signatures.module';

import { DocumentEntity } from './entities/document.entity';
import { DocumentsGroupEntity } from './entities/documents-group.entity';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';
import { DocumentsGroupsController } from './documents-groups.controller';
import { DocumentsGroupsService } from './documents-groups.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      FileEntity,
      DocumentEntity,
      OrganizationEntity,
      DocumentsGroupEntity,
    ]),
    RoutesModule,
    CommentsModule,
    SignaturesModule,
    PdfModule,
    FilesModule,
    TemplaterModule,
    RelationsModule,
    ReviewsModule,
    forwardRef(() => NqesModule),
  ],
  providers: [DocumentsService, DocumentsGroupsService],
  controllers: [DocumentsController, DocumentsGroupsController],
  exports: [DocumentsService, DocumentsGroupsService],
})
export class DocumentsModule {}

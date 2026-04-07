import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { FileEntity } from '../../files/entities/file.entity';
import { FilesModule } from '../../files/files.module';
import { PdfModule } from '../../pdf/pdf.module';
import { TemplaterModule } from '../../templater/templater.module';
import { ApplicationTypeEntity } from '../applications-types/entities/application-type.entity';
import { CommentsModule } from '../comments/comments.module';
import { NqesModule } from '../nqes/nqes.module';
import { PersonEntity } from '../people/entities/person.entity';
import { RelationsModule } from '../relations/relations.module';
import { RoutesModule } from '../routes/routes.module';
import { SignaturesModule } from '../signatures/signatures.module';

import { ApplicationEntity } from './entities/application.entity';
import { ApplicationsController } from './applications.controller';
import { ApplicationsService } from './applications.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([PersonEntity, ApplicationEntity, ApplicationTypeEntity, FileEntity]),
    CommentsModule,
    RoutesModule,
    SignaturesModule,
    PdfModule,
    FilesModule,
    forwardRef(() => NqesModule),
    TemplaterModule,
    RelationsModule,
  ],
  controllers: [ApplicationsController],
  providers: [ApplicationsService],
  exports: [ApplicationsService],
})
export class ApplicationsModule {}

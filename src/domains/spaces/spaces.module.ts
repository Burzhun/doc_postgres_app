import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { FilesModule } from '../../files/files.module';
import { MailModule } from '../../mail/mail.module';
import { DocumentsTypesModule } from '../documents-types/documents-types.module';
import { PeopleModule } from '../people/people.module';
import { UsersModule } from '../users/users.module';

import { SpaceEntity } from './entities/space.entity';
import { SystemTemplatesSettingsEntity } from './entities/system-templates-settings.entity';
import { SpacesController } from './spaces.controller';
import { SpacesService } from './spaces.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([SpaceEntity, SystemTemplatesSettingsEntity]),
    PeopleModule,
    forwardRef(() => UsersModule),
    forwardRef(() => FilesModule),
    MailModule,
    DocumentsTypesModule,
  ],
  providers: [SpacesService],
  controllers: [SpacesController],
  exports: [SpacesService],
})
export class SpacesModule {}

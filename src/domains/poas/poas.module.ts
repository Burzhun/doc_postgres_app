import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { getAstralPlatformApiConfig } from 'src/configs/astral-poa.config';

import { FilesModule } from '../../files/files.module';
import { MailModule } from '../../mail/mail.module';
import { OrganizationEntity } from '../organizations/entities/organization.entity';
import { PersonEntity } from '../people/entities/person.entity';
import { PeopleModule } from '../people/people.module';

import { PoaEntity } from './entities/poa.entity';
import { PoasController } from './poas.controller';
import { PoasService } from './poas.service';

@Module({
  imports: [
    HttpModule.registerAsync({ inject: [ConfigService], useFactory: getAstralPlatformApiConfig }),
    PeopleModule,
    TypeOrmModule.forFeature([PoaEntity, OrganizationEntity, PersonEntity]),
    MailModule,
    FilesModule,
  ],
  providers: [PoasService],
  controllers: [PoasController],
})
export class PoasModule {}

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AstralPlatformModule } from '../../astral-platform/astral-platform.module';
import { FilesModule } from '../../files/files.module';
import { NqesModule } from '../nqes/nqes.module';

import { PersonEntity } from './entities/person.entity';
import { PeopleController } from './people.controller';
import { PeopleService } from './people.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([PersonEntity]),
    FilesModule,
    AstralPlatformModule,
    NqesModule,
  ],
  providers: [PeopleService],
  controllers: [PeopleController],
  exports: [PeopleService, TypeOrmModule],
})
export class PeopleModule {}

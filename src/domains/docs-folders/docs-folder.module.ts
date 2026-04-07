import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { DocsFolderEntity } from './entities/docs-folder.entity';
import { DocsFolderController } from './docs-folder.controller';
import { DocsFolderService } from './docs-folder.service';

@Module({
  imports: [TypeOrmModule.forFeature([DocsFolderEntity])],
  providers: [DocsFolderService],
  controllers: [DocsFolderController],
})
export class DocsFolderModule {}

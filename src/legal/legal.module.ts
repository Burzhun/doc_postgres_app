import { Module } from '@nestjs/common';

import { FilesModule } from '../files/files.module';

import { LegalService } from './legal.service';

@Module({
  imports: [FilesModule],
  providers: [LegalService],
  exports: [LegalService],
})
export class LegalModule {}

import { Module } from '@nestjs/common';
import { AstralPlatformModule } from 'src/astral-platform/astral-platform.module';
import { BillingStatementModule } from 'src/domains/billing-statements/billing-statements.module';

import { DocumentsModule } from '../../domains/documents/documents.module';
import { FilesModule } from '../../files/files.module';

import { Sync1cController } from './sync-1c.controller';
import { Sync1cService } from './sync-1c.service';

@Module({
  imports: [FilesModule, DocumentsModule, BillingStatementModule, AstralPlatformModule],
  controllers: [Sync1cController],
  providers: [Sync1cService],
})
export class Sync1cModule {}

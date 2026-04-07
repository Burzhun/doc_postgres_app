import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { BillingStatementEntity } from './entities/billing-statement.entity';
import { BillingStatementsController } from './billing-statements.controller';
import { BillingStatementService } from './billing-statements.service';

@Module({
  imports: [TypeOrmModule.forFeature([BillingStatementEntity])],
  providers: [BillingStatementService],
  exports: [BillingStatementService],
  controllers: [BillingStatementsController],
})
export class BillingStatementModule {}

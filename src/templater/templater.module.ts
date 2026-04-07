import { Module } from '@nestjs/common';

import { TemplaterController } from './templater.controller';
import { TemplaterService } from './templater.service';

@Module({
  providers: [TemplaterService],
  exports: [TemplaterService],
  controllers: [TemplaterController],
})
export class TemplaterModule {}

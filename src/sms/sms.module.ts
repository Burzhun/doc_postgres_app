import { HttpModule } from '@nestjs/axios';
import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { getSmsConfig } from '../configs/sms.config';

import { SmsService } from './sms.service';

@Global()
@Module({
  imports: [
    HttpModule.registerAsync({
      inject: [ConfigService],
      useFactory: getSmsConfig,
    }),
  ],
  providers: [SmsService],
  exports: [SmsService],
})
export class SmsModule {}

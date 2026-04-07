import { Global, Module, Provider } from '@nestjs/common';

import { IMailModuleAsyncOptions } from './interfaces/async-options.interface';
import { MAIL_MODULE_OPTIONS } from './mail.constants';
import { MailService } from './mail.service';

@Global()
@Module({})
export class MailModule {
  static forRootAsync(options: IMailModuleAsyncOptions) {
    const asyncOptions = this.createAsyncOptionsProvider(options);

    return {
      module: MailModule,
      imports: options.imports,
      providers: [MailService, asyncOptions],
      exports: [MailService],
    };
  }

  private static createAsyncOptionsProvider(options: IMailModuleAsyncOptions): Provider {
    return {
      provide: MAIL_MODULE_OPTIONS,
      useFactory: async (...args: any[]) => {
        const config = await options.useFactory(...args);
        return config;
      },
      inject: options.inject ?? [],
    };
  }
}

import { ModuleMetadata } from '@nestjs/common';
import {} from 'nodemailer';

export interface IMailTransportOptions {
  user: string;
  pass: string;
}

export interface IMailModuleAsyncOptions extends Pick<ModuleMetadata, 'imports'> {
  useFactory: (...args: any[]) => Promise<IMailTransportOptions> | IMailTransportOptions;
  inject?: any[];
}

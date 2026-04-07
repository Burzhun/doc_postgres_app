import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { AxiosError } from 'axios';

import { FilesService } from '../files/files.service';

import { AstralApiService } from './astral-api.service';

@Injectable()
export class AstralFilesService {
  private logger = new Logger(AstralFilesService.name);

  constructor(
    private readonly apiService: AstralApiService,
    private readonly filesService: FilesService,
  ) {}

  async postFileFromS3(fileId: string) {
    const stored = await this.filesService.getFileById(fileId);
    const body = await stored.body.transformToByteArray();

    return await this.apiService.postFile(Buffer.from(body), stored.filename);
  }

  async postFileBuffer(buffer: Buffer, filename: string) {
    return await this.apiService.postFile(buffer, filename);
  }

  async getFileById(id: string) {
    try {
      const result = await this.apiService.getFile(id);
      return result.data;
    } catch (e) {
      if (e instanceof AxiosError) {
        throw new HttpException(e.message, e.status ?? 500);
      }

      throw new InternalServerErrorException();
    }
  }

  async getFileMeta(id: string) {
    const response = await this.apiService.getFileMeta(id);
    if ('file' in response.data) {
      return response.data;
    } else {
      throw new BadRequestException(response.data.code + ': ' + response.data.title);
    }
  }
}

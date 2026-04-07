import { MemoryStoredFile } from 'nestjs-form-data';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectEntityManager, InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { EntityManager, Repository } from 'typeorm';

import { formatFileName } from '../shared/lib/files';

import { FileEntity } from './entities/file.entity';

@Injectable()
export class FilesService {
  private readonly client: S3Client;
  private readonly bucketName: string;

  constructor(
    private configService: ConfigService,
    @InjectRepository(FileEntity) private readonly repo: Repository<FileEntity>,
    @InjectEntityManager() private readonly entityManager: EntityManager,
  ) {
    this.bucketName = this.configService.get('S3_BUCKET_NAME') as string;

    this.client = new S3Client({
      region: this.configService.get('S3_REGION') as string,
      endpoint: 'https://storage.yandexcloud.net/',
      credentials: {
        accessKeyId: this.configService.get('S3_ACCESS_KEY') as string,
        secretAccessKey: this.configService.get('S3_SECRET_ACCESS_KEY') as string,
      },
      forcePathStyle: true,
    });
  }

  async uploadFileAsBuffer(buffer: Buffer, filename: string, mimeType: string, em: EntityManager) {
    try {
      const id = randomUUID() as string;

      const formattedFileName = formatFileName(filename);

      const command = new PutObjectCommand({
        Bucket: this.bucketName,
        Key: id,
        Body: buffer,
        ContentType: mimeType,
        Metadata: {
          originalName: encodeURIComponent(formattedFileName),
        },
      });

      await this.client.send(command);

      return em.save(
        em.create(FileEntity, {
          id,
          name: formattedFileName,
          size: buffer.length,
        }),
      );
    } catch (e) {
      throw new InternalServerErrorException(e);
    }
  }

  async uploadFile(file: MemoryStoredFile) {
    try {
      const formattedFilename = formatFileName(
        Buffer.from(file.originalName, 'latin1').toString('utf8'),
      );

      const buffer: Buffer = file.buffer;
      const id = randomUUID() as string;

      const command = new PutObjectCommand({
        Bucket: this.bucketName,
        Key: id,
        Body: buffer,
        ContentType: file.mimeType,
        Metadata: {
          originalName: encodeURIComponent(formattedFilename),
        },
      });

      await this.client.send(command);

      return this.repo.save(
        this.repo.create({
          id,
          name: formattedFilename,
          size: buffer.length,
        }),
      );
    } catch (e) {
      throw new InternalServerErrorException(e);
    }
  }

  async getFileById(id: string, em?: EntityManager) {
    let file: FileEntity | null;
    if (em) {
      file = await this.repo.findOneBy({ id });
    } else {
      file = await this.entityManager.findOneBy(FileEntity, { id });
    }

    if (!file) {
      throw new NotFoundException();
    }

    try {
      const command = new GetObjectCommand({
        Bucket: this.bucketName,
        Key: id,
      });

      const r = await this.client.send(command);

      if (!r.Body) throw new InternalServerErrorException();
      return {
        body: r.Body,
        contentType: r.ContentType,
        filename: file.name,
        size: file.size,
      };
    } catch (e) {
      console.error(e);
      throw new InternalServerErrorException(e);
    }
  }

  async deleteS3File(id: string) {
    return await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: id,
      }),
    );
  }

  async updateS3File(
    id: string,
    fileName: string,
    buffer: Uint8Array,
    contentType: string,
    deleteOldFile = true,
  ) {
    try {
      if (deleteOldFile) {
        const deleteFileRequest = new DeleteObjectCommand({
          Bucket: this.bucketName,
          Key: id,
        });
        await this.client.send(deleteFileRequest);
      }
      const saveCommand = new PutObjectCommand({
        Bucket: this.bucketName,
        Key: id,
        Body: buffer,
        ContentType: contentType,
        Metadata: {
          originalName: encodeURIComponent(fileName),
        },
      });

      await this.client.send(saveCommand);
      if (!deleteOldFile) {
        await this.repo.save(
          this.repo.create({
            id,
            name: fileName,
            size: buffer.length,
          }),
        );
      }
    } catch (e) {
      console.error(e);
      throw new InternalServerErrorException(e);
    }
  }
}

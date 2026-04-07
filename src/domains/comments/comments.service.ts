import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { CommentEntity } from './entities/comment.entity';

@Injectable()
export class CommentsService {
  constructor(@InjectRepository(CommentEntity) private repo: Repository<CommentEntity>) {}

  getDocumentComments(documentId: string) {
    return this.repo.find({
      where: { documentId },
      relations: { person: true },
      order: { createdAt: 'ASC' },
    });
  }

  async addDocumentComment(documentId: string, personId: string, text: string) {
    await this.repo.save(this.repo.create({ personId, documentId, text }));
  }

  getApplicationComments(applicationId: string) {
    return this.repo.find({
      where: { applicationId },
      relations: { person: true },
      order: { createdAt: 'ASC' },
    });
  }

  async addApplicationComment(applicationId: string, personId: string, text: string) {
    await this.repo.save(this.repo.create({ personId, applicationId, text }));
  }
}

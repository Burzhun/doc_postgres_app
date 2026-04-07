import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ApplicationEntity } from '../applications/entities/application.entity';
import { DocumentEntity } from '../documents/entities/document.entity';

import { CommentEntity } from './entities/comment.entity';
import { CommentsService } from './comments.service';

@Module({
  imports: [TypeOrmModule.forFeature([CommentEntity, ApplicationEntity, DocumentEntity])],
  providers: [CommentsService],
  exports: [CommentsService],
})
export class CommentsModule {}

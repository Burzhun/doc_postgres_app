import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { formatDatetime } from '../../shared/lib/dates';
import { getFullName } from '../../shared/lib/person';
import { DocumentEntity } from '../documents/entities/document.entity';
import { SesEntity } from '../signatures/entities/ses.entity';
import { UserEntity } from '../users/entities/user.entity';

import { ReviewEntity } from './entities/review.entity';

@Injectable()
export class ReviewService {
  secretKey: string;

  constructor(@InjectRepository(ReviewEntity) private repo: Repository<ReviewEntity>) {}

  async reviewDocument(
    document: DocumentEntity,
    user: UserEntity,
    signature: SesEntity,
    em: EntityManager,
  ) {
    const review = await em.save(
      em.create(ReviewEntity, {
        userId: user.id,
        documentId: document.id,
        sesSignatureId: signature.id,
      }),
    );

    return review;
  }

  async generateSignaturesData(id: string) {
    const sesSignatures = await this.repo.find({
      where: {
        documentId: id,
      },
      relations: {
        user: {
          person: {
            employees: {
              position: true,
              organization: true,
            },
          },
        },
        sesSignature: true,
      },
      order: {
        sesSignature: {
          signedAt: 'ASC',
        },
      },
    });
    return sesSignatures.map((s) => ({
      fullName: getFullName(s.user!.person!),
      positions: s
        .user!.person!.employees.map((e) => e.position)
        .flat()
        .filter((pos, idx, arr) => !!pos && arr.indexOf(pos) === idx)
        .map((pos) => pos!.name)
        .join(', '),
      doneAt: s.sesSignature?.signedAt ? formatDatetime(s.sesSignature.signedAt) : null,
    }));
  }
}

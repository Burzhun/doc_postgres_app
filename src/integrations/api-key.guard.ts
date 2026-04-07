import { BadRequestException, CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { InjectEntityManager } from '@nestjs/typeorm';
import { Request } from 'express';
import { EntityManager } from 'typeorm';

import { IntegrationEntity } from './sync-1c/entities/integration.entity';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(
    @InjectEntityManager()
    private readonly em: EntityManager,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    const headerKey = req.header('x-api-key');
    const spaceId = req.params['spaceId'];

    if (!headerKey || !spaceId) {
      throw new BadRequestException('Не указаны API ключ или spaceId');
    }

    const integration = await this.em.findOne(IntegrationEntity, {
      where: { spaceId: spaceId },
    });
    if (!integration) {
      throw new BadRequestException('Пространство не найдено');
    }

    if (integration.apiKey !== headerKey) {
      throw new BadRequestException('Некорректный API ключ');
    }

    return true;
  }
}

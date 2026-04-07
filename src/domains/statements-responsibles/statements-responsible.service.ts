import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { OrganizationEntity } from '../organizations/entities/organization.entity';
import { PersonEntity } from '../people/entities/person.entity';
import { StatementEntity } from '../statements/entities/statement.entity';

import { CreateStatementResponsibleDto } from './dto/create-statement-responsible.dto';
import { StatementResponsibleEntity } from './entities/statement-responsible.entity';
import { StatementResponsiblesErrors } from './statements-responsibles.constants';

@Injectable()
export class StatementsResponsibleService {
  constructor(
    @InjectRepository(StatementResponsibleEntity)
    private readonly repo: Repository<StatementResponsibleEntity>,
  ) {}

  async create(spaceId: string, { organizationId, personId }: CreateStatementResponsibleDto) {
    const organizationExists = await this.repo.manager.existsBy(OrganizationEntity, {
      id: organizationId,
      spaceId,
    });
    if (!organizationExists)
      throw new BadRequestException(StatementResponsiblesErrors.ORGANIZATION_NOT_FOUND);

    const personExists = await this.repo.manager.existsBy(PersonEntity, {
      id: personId,
      spaceId,
    });
    if (!personExists) throw new BadRequestException(StatementResponsiblesErrors.PERSON_NOT_FOUND);

    const responsible = await this.repo.findOne({
      where: { organizationId, personId, spaceId },
      withDeleted: true,
    });
    if (responsible && !responsible.deletedAt) {
      throw new BadRequestException(StatementResponsiblesErrors.ALREADY_ADDED);
    }
    // в TypeORM не работает softDelete, если PK составной (2 и более колонки)
    // поэтому нужно обновлять руками колонку deleted_at для корректного поведения
    if (responsible) {
      responsible.deletedAt = null;
      await this.repo.save(responsible);
    } else {
      await this.repo.save(this.repo.create({ organizationId, personId, spaceId }));
    }

    return this.repo.findOne({
      where: { organizationId, personId },
      relations: {
        organization: true,
        person: true,
      },
    });
  }

  async delete(spaceId: string, organizationId: string, personId: string) {
    const statementResponsible = await this.repo.findOneBy({
      organizationId,
      personId,
      spaceId,
    });
    if (!statementResponsible) throw new NotFoundException();

    const takenStatements = await this.repo.manager.existsBy(StatementEntity, {
      responsiblePersonId: personId,
      organizationId,
    });

    if (takenStatements) {
      throw new BadRequestException(StatementResponsiblesErrors.ASSIGNED_STATEMENTS);
    }

    statementResponsible.deletedAt = new Date();
    await this.repo.save(statementResponsible);
  }

  async getList(spaceId: string) {
    const data = await this.repo.find({
      where: {
        spaceId,
      },
      relations: {
        organization: true,
        person: true,
      },
    });

    return { data, total: data.length };
  }
}

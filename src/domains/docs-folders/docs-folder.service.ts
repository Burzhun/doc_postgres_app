import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import { DepartmentEntity } from '../departments/entities/department.entity';
import { DocumentEntity, DocumentStatus } from '../documents/entities/document.entity';
import { EmployeeEntity } from '../employees/entities/employee.entity';
import { OrganizationEntity } from '../organizations/entities/organization.entity';
import { PositionEntity } from '../positions/entities/position.entity';
import { UserEntity } from '../users/entities/user.entity';

import { CreateDocsFolderDto } from './dto/create-docs-folder.dto';
import { UpdateDocsFolderDto } from './dto/update-docs-folder.dto';
import { DocsFolderEntity } from './entities/docs-folder.entity';

@Injectable()
export class DocsFolderService {
  constructor(
    @InjectRepository(DocsFolderEntity) private readonly repo: Repository<DocsFolderEntity>,
  ) {}

  async create(spaceId: string, dto: CreateDocsFolderDto): Promise<DocsFolderEntity> {
    const uniqueDocumentIds = [...new Set(dto.documentIds)];
    if (uniqueDocumentIds.length !== dto.documentIds.length) {
      throw new BadRequestException('Список документов содержит дублирующиеся идентификаторы');
    }
    const em = this.repo.manager;
    const organization = await em.findOneBy(OrganizationEntity, {
      id: dto.organizationId,
      spaceId,
    });
    if (!organization) {
      throw new NotFoundException('Организация не найдена');
    }

    const documents = await em.findBy(DocumentEntity, { id: In(dto.documentIds) });
    this.checkExisting(dto.documentIds, documents, 'Документы');

    const nonCompletedDoc = documents.find((d) => d.status !== DocumentStatus.COMPLETED);
    if (nonCompletedDoc) {
      throw new BadRequestException(
        'В папку можно добавлять только документы с завершённым маршрутом',
      );
    }

    const departments = dto.departmentIds?.length
      ? await em.findBy(DepartmentEntity, { id: In(dto.departmentIds) })
      : [];

    const positions = dto.positionIds?.length
      ? await em.findBy(PositionEntity, { id: In(dto.positionIds) })
      : [];

    this.checkExisting(dto.departmentIds, departments, 'Отделы');
    this.checkExisting(dto.positionIds, positions, 'Должности');

    const folder = this.repo.create({
      spaceId,
      name: dto.name,
      description: dto.description ?? null,
      organizationId: dto.organizationId,
      documents,
      departments,
      positions,
    });

    const saved = await this.repo.save(folder);
    return this.findById(saved.id);
  }

  private checkExisting(ids: string[] | undefined, entities: { id: string }[], label: string) {
    if (!ids?.length) return;
    if (entities.length !== ids.length) {
      const foundIds = entities.map((e) => e.id);
      const missing = ids.filter((id) => !foundIds.includes(id));
      throw new NotFoundException(`${label} с id ${missing} не найдены`);
    }
  }

  async update(id: string, spaceId: string, dto: UpdateDocsFolderDto): Promise<DocsFolderEntity> {
    const folder = await this.repo.findOne({
      where: { id: id, spaceId },
      relations: { documents: true, departments: true, positions: true },
    });
    if (!folder) {
      throw new NotFoundException('Папка не найдена');
    }
    const em = this.repo.manager;

    if (dto.organizationId) {
      const organization = await em.findOneBy(OrganizationEntity, {
        id: dto.organizationId,
        spaceId,
      });
      if (!organization) {
        throw new NotFoundException('Организация не найдена');
      }
      folder.organizationId = dto.organizationId;
    }

    if (dto.name !== undefined) {
      folder.name = dto.name;
    }
    if ('description' in dto) {
      folder.description = dto.description ?? null;
    }

    if (dto.documentIds !== undefined) {
      const uniqueDocumentIds = [...new Set(dto.documentIds)];
      if (uniqueDocumentIds.length !== dto.documentIds.length) {
        throw new BadRequestException('Список документов содержит дублирующиеся идентификаторы');
      }

      const documents = await em.findBy(DocumentEntity, { id: In(dto.documentIds) });
      this.checkExisting(dto.documentIds, documents, 'Документы');

      const nonCompletedDoc = documents.find((d) => d.status !== DocumentStatus.COMPLETED);
      if (nonCompletedDoc) {
        throw new BadRequestException(
          'В папку можно добавлять только документы с завершённым маршрутом',
        );
      }
      folder.documents = documents;
    }

    if (dto.departmentIds !== undefined) {
      folder.departments = dto.departmentIds.length
        ? await em.findBy(DepartmentEntity, { id: In(dto.departmentIds) })
        : [];
      this.checkExisting(dto.departmentIds, folder.departments, 'Отделы');
    }

    if (dto.positionIds !== undefined) {
      folder.positions = dto.positionIds.length
        ? await em.findBy(PositionEntity, { id: In(dto.positionIds) })
        : [];
      this.checkExisting(dto.positionIds, folder.positions, 'Должности');
    }

    await this.repo.save(folder);
    return this.findById(id);
  }

  async findById(id: string) {
    const folder = await this.repo.findOne({
      where: { id },
      relations: {
        documents: true,
        departments: true,
        positions: true,
        organization: true,
      },
    });
    if (!folder) {
      throw new NotFoundException('Папка не найдена');
    }
    return folder;
  }

  async delete(spaceId: string, folderId: string): Promise<void> {
    const folder = await this.repo.findOneBy({ id: folderId, spaceId });
    if (!folder) {
      throw new NotFoundException('Папка не найдена');
    }
    await this.repo.delete({ id: folderId });
  }

  async getForEmployee(spaceId: string, user: UserEntity): Promise<DocsFolderEntity[]> {
    if (!user.personId) {
      return [];
    }

    const employees = await this.repo.manager
      .createQueryBuilder(EmployeeEntity, 'employee')
      .innerJoin('employee.organization', 'org', 'org.space_id = :spaceId', { spaceId })
      .where('employee.personId = :personId', { personId: user.personId })
      .andWhere('(employee.dismissed_date IS NULL OR employee.dismissed_date > CURRENT_DATE)')
      .getMany();

    if (!employees.length) {
      return [];
    }

    const organizationIds = employees.map((e) => e.organizationId);
    const departmentIds = employees.map((e) => e.departmentId);
    const positionIds = employees.map((e) => e.positionId);

    return this.repo
      .createQueryBuilder('folder')
      .leftJoinAndSelect('folder.documents', 'doc')
      .leftJoinAndSelect('folder.departments', 'dept')
      .leftJoinAndSelect('folder.positions', 'pos')
      .leftJoinAndSelect('doc.documentType', 'documentType')
      .leftJoinAndSelect('doc.printFormFile', 'printFormFile')
      .leftJoinAndSelect('doc.reviews', 'reviews')
      .where('folder.space_id = :spaceId', { spaceId })
      .andWhere('folder.organization_id IN (:...organizationIds)', { organizationIds })
      .andWhere(
        `(
          (
            NOT EXISTS (SELECT 1 FROM docs_folders_departments dfd WHERE dfd.docs_folder_id = folder.id)
            AND NOT EXISTS (SELECT 1 FROM docs_folders_positions dfp WHERE dfp.docs_folder_id = folder.id)
          )
          OR EXISTS (SELECT 1 FROM docs_folders_departments dfd WHERE dfd.docs_folder_id = folder.id AND dfd.department_id IN (:...departmentIds))
          OR EXISTS (SELECT 1 FROM docs_folders_positions dfp WHERE dfp.docs_folder_id = folder.id AND dfp.position_id IN (:...positionIds))
        )`,
        { departmentIds, positionIds },
      )
      .distinct(true)
      .getMany();
  }

  async getList(spaceId: string): Promise<DocsFolderEntity[]> {
    return this.repo.find({
      where: { spaceId },
      relations: { documents: true, departments: true, positions: true },
      order: { createdAt: 'DESC' },
    });
  }
}

import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectEntityManager } from '@nestjs/typeorm';
import { EntityManager } from 'typeorm';

import { FilesService } from '../../files/files.service';
import { MailService } from '../../mail/mail.service';
import {
  createDefaultApplicationsTypes,
  updateDefaultApplicationsTypeFiles,
} from '../../scripts/create-default-applications-types';
import { createDefaultDocumentsTypesBySpaceId } from '../../scripts/create-default-documents-types';
import { createDefaultPersonalDocumentsTypesBySpaceId } from '../../scripts/create-default-personal-documents-types';
import { createDefaultRoutesTemplates } from '../../scripts/create-default-routes-templates';
import {
  createDefaultStatementsTypes,
  updateDefaultStatementsTypeFiles,
} from '../../scripts/create-default-statements-types';
import { PeopleService } from '../people/people.service';
import { UsersService } from '../users/users.service';

import { CreateSpaceDto } from './dto/create-space.dto';
import { SystemTemplateSettingsDto } from './dto/create-template-settings.dto';
import { RegisterSpaceDto } from './dto/register-space.dto';
import { SpaceEntity } from './entities/space.entity';
import {
  SystemTemplatesSettingsEntity,
  SystemTemplateType,
} from './entities/system-templates-settings.entity';

@Injectable()
export class SpacesService {
  constructor(
    private readonly peopleService: PeopleService,
    private readonly usersService: UsersService,
    private readonly mailService: MailService,
    private readonly configService: ConfigService,
    private readonly filesService: FilesService,
    @InjectEntityManager() private readonly entityManager: EntityManager,
  ) {}

  async register(dto: RegisterSpaceDto) {
    const { email, password, spaceName } = await this.entityManager.transaction(async (em) => {
      const space = await em.save(em.create(SpaceEntity, { name: dto.name }));

      const person = await this.peopleService.create(space.id, dto.person, em);
      await this.usersService.createAsAdmin(
        {
          login: person.email!,
          spaceId: space.id,
          personId: person.id,
          password: dto.person.password,
        },
        em,
      );

      await createDefaultDocumentsTypesBySpaceId(space.id, em);
      await createDefaultRoutesTemplates(space.id, em);
      await createDefaultApplicationsTypes(space.id, this.filesService, em);
      await createDefaultStatementsTypes(space.id, this.filesService, em);

      return { email: person.email!, password: dto.person.password, spaceName: space.name };
    });

    await this.mailService.sendMail({
      to: email,
      subject: 'Создание пространства в Эффектум КЭДО',
      text:
        `Было создано пространство "${spaceName}" в системе Эффектум КЭДО\n\n` +
        `Ссылка: ${this.configService.get<string>('FRONTEND_HOST')!} \n` +
        `Логин: ${email}\n` +
        `Пароль: ${password}`,
    });
  }

  async initDefaults(spaceId: string) {
    await this.entityManager.transaction(async (em) => {
      const isExists = await em.existsBy(SpaceEntity, { id: spaceId });
      if (!isExists) {
        throw new NotFoundException();
      }

      await createDefaultRoutesTemplates(spaceId, em);
      await createDefaultApplicationsTypes(spaceId, this.filesService, em);
      await createDefaultStatementsTypes(spaceId, this.filesService, em);
      await createDefaultPersonalDocumentsTypesBySpaceId(spaceId, em);
    });
  }

  async updateTemplateFiles(spaceId: string) {
    await this.entityManager.transaction(async (em) => {
      const isExists = await em.existsBy(SpaceEntity, { id: spaceId });
      if (!isExists) {
        throw new NotFoundException();
      }
      await createDefaultRoutesTemplates(spaceId, em);

      await updateDefaultApplicationsTypeFiles(spaceId, this.filesService, em);
      await updateDefaultStatementsTypeFiles(spaceId, this.filesService, em);
    });
  }

  create(dto: CreateSpaceDto) {
    const newSpace = this.entityManager.create(SpaceEntity, { name: dto.name });
    return this.entityManager.save(newSpace);
  }

  async checkIfExistsOrThrow(id: string, em?: EntityManager) {
    const isExists = (em ?? this.entityManager).existsBy(SpaceEntity, { id });
    if (!isExists) throw new BadRequestException(`space with id ${id} not found`);
  }

  async findById(id: string) {
    const space = await this.entityManager.findOneBy(SpaceEntity, { id });

    if (!space) {
      throw new NotFoundException();
    }

    return space;
  }

  async findAll() {
    const [data, count] = await this.entityManager.findAndCount(SpaceEntity);

    return { data, count };
  }

  async getSystemTemplateSettings(spaceId: string) {
    const templateSettings = await this.entityManager.find(SystemTemplatesSettingsEntity, {
      where: {
        spaceId,
      },
    });
    return templateSettings;
  }

  async addSystemTemplateSetting(spaceId: string, dto: SystemTemplateSettingsDto) {
    let templateSetting = await this.entityManager.findOne(SystemTemplatesSettingsEntity, {
      where: {
        spaceId,
        key: dto.key,
      },
    });
    if (templateSetting) {
      templateSetting.fileId = dto.fileId;
    } else {
      templateSetting = this.entityManager.create(SystemTemplatesSettingsEntity, {
        fileId: dto.fileId,
        key: dto.key,
        spaceId,
      });
    }
    const newSetting = await this.entityManager.save(
      SystemTemplatesSettingsEntity,
      templateSetting,
    );
    return newSetting;
  }

  async deleteSystemTemplateSettings(spaceId: string, key: SystemTemplateType) {
    const templateSetting = await this.entityManager.findOne(SystemTemplatesSettingsEntity, {
      where: {
        spaceId,
        key,
      },
    });
    if (templateSetting)
      await this.entityManager.delete(SystemTemplatesSettingsEntity, { key: templateSetting.key });
  }
}

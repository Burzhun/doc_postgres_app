import { HttpModule } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';

import { type MockedRepository, mockRepository } from '../../shared/tests/mock-repository';
import { OrganizationEntity } from '../organizations/entities/organization.entity';
import { StatementEntity } from '../statements/entities/statement.entity';

import { StatementResponsibleEntity } from './entities/statement-responsible.entity';
import { StatementsResponsibleService } from './statements-responsible.service';
import { StatementResponsiblesErrors } from './statements-responsibles.constants';

describe('[StatementsResponsiblesService]: сервис реестра ответственных за справки по организациям', () => {
  let statementsResponsibleService: StatementsResponsibleService;
  let repo: MockedRepository<StatementResponsibleEntity>;

  let spaceId: string;
  let personId: string;
  let organizationId: string;

  beforeEach(async () => {
    spaceId = randomUUID();
    personId = randomUUID();
    organizationId = randomUUID();

    repo = mockRepository<StatementResponsibleEntity>();

    const module: TestingModule = await Test.createTestingModule({
      imports: [HttpModule],
      providers: [
        ConfigService,
        StatementsResponsibleService,
        {
          provide: getRepositoryToken(StatementResponsibleEntity),
          useValue: repo,
        },
      ],
    }).compile();

    statementsResponsibleService = module.get<StatementsResponsibleService>(
      StatementsResponsibleService,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('[setResponsible]: добавление ответственного в реестр', () => {
    it('Должен добавить ответственного', async () => {
      // организация и физ. лицо существуют
      repo.manager.existsBy.mockResolvedValue(true);

      // ответственного нет в базе
      repo.findOne.mockResolvedValue(null);

      // ======================================================

      await statementsResponsibleService.create(spaceId, {
        organizationId,
        personId,
      });

      // ======================================================

      // Проверяем, что save был вызван с правильными данными
      expect(repo.save).toHaveBeenCalledTimes(1);
      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          spaceId,
          personId,
          organizationId,
        }),
      );
      expect(repo.save).toHaveBeenCalledWith(
        expect.not.objectContaining({ deletedAt: expect.any(Date) }),
      );
    });

    it('Должен обнулить deletedAt ответственного после повторного добавления', async () => {
      const found = new StatementResponsibleEntity();
      found.organizationId = organizationId;
      found.spaceId = spaceId;
      found.personId = personId;
      found.deletedAt = new Date();

      // проверка существования организации
      repo.manager.existsBy.mockResolvedValueOnce(true);

      // проверка существования физ. лица
      repo.manager.existsBy.mockResolvedValueOnce(true);

      // найден в базе с deletedAt != null
      repo.findOne.mockResolvedValue(found);

      // ======================================================

      await statementsResponsibleService.create(spaceId, {
        organizationId,
        personId,
      });

      // ======================================================

      // Проверяем, что save был вызван с правильными данными (deletedAt = null)
      expect(repo.save).toHaveBeenCalledTimes(1);
      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          organizationId,
          personId,
          spaceId,
          deletedAt: null,
        }),
      );
    });

    it('Должен выбросить ошибку, если не найдена организация', async () => {
      // оганизации с переданным id не существует
      repo.manager.existsBy.mockResolvedValueOnce(false);

      // ======================================================

      await expect(async () => {
        await statementsResponsibleService.create(spaceId, {
          organizationId,
          personId,
        });
      }).rejects.toThrow(StatementResponsiblesErrors.ORGANIZATION_NOT_FOUND);

      // ======================================================

      // Проверяем, что save не был вызван
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('Должен выбросить ошибку, если не найдено физ. лицо', async () => {
      // оганизация существует, но нет физ. лица
      repo.manager.existsBy.mockImplementation((cls, _) =>
        Promise.resolve(cls === OrganizationEntity),
      );

      // ======================================================

      await expect(async () => {
        await statementsResponsibleService.create(spaceId, {
          organizationId,
          personId,
        });
      }).rejects.toThrow(StatementResponsiblesErrors.PERSON_NOT_FOUND);

      // ======================================================

      // Проверяем, что save НЕ был вызван
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('Должен выбросить ошибку при повторном добавлении одного и того же физ. лица в реестр по организации', async () => {
      // пользователь не удален из реестра ответственных (deletedAt = null)
      const found = new StatementResponsibleEntity();
      found.organizationId = organizationId;
      found.spaceId = spaceId;
      found.personId = personId;
      found.deletedAt = null;

      // организация и физ. лицо существуют
      repo.manager.existsBy.mockResolvedValue(true);

      // ответственный найден
      repo.findOne.mockResolvedValue(found);

      // ======================================================

      await expect(async () => {
        await statementsResponsibleService.create(spaceId, {
          organizationId,
          personId,
        });
      }).rejects.toThrow(StatementResponsiblesErrors.ALREADY_ADDED);

      // ======================================================

      // Проверяем, что save не был вызван
      expect(repo.save).not.toHaveBeenCalled();
    });
  });

  describe('[getList]: получение списка ответственных', () => {
    it('Должен вернуть список ответственных с итоговым количеством', async () => {
      const item1 = new StatementResponsibleEntity();
      const item2 = new StatementResponsibleEntity();
      const data = [item1, item2];

      repo.find.mockResolvedValueOnce(data);

      const result = await statementsResponsibleService.getList(spaceId);

      expect(repo.find).toHaveBeenCalledWith(expect.objectContaining({ where: { spaceId } }));
      expect(result).toEqual({ data, total: data.length });
    });
  });

  describe('[delete]: удаление ответственного из реестра', () => {
    it('Должен удалить ответственного', async () => {
      const found = new StatementResponsibleEntity();
      found.organizationId = organizationId;
      found.spaceId = spaceId;
      found.personId = personId;
      found.deletedAt = null;

      // удаляемый ответственный существует
      repo.findOneBy.mockResolvedValue(found);

      // удаляемый ответственный не привязан к справкам
      repo.manager.existsBy.mockResolvedValue(false);

      // ==========================================================================

      await statementsResponsibleService.delete(spaceId, organizationId, personId);

      // ==========================================================================

      // корректно была проведена проверка на привязку к справкам
      expect(repo.manager.existsBy).toHaveBeenCalledWith(
        StatementEntity,
        expect.objectContaining({
          responsiblePersonId: personId,
          organizationId,
        }),
      );

      // корректно было проведено удаление (через обновление deletedAt)
      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          deletedAt: expect.any(Date),
        }),
      );
    });

    it('Должен выбросить ошибку, если ответственный не найден', async () => {
      // ответственный не найден
      repo.findOneBy.mockResolvedValue(null);

      // ==========================================================================

      await expect(async () => {
        await statementsResponsibleService.delete(spaceId, organizationId, personId);
      }).rejects.toThrow();

      // ==========================================================================

      // сохранение не было вызвано
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('Должен выбросить ошибку, если ответственный назначен на справку', async () => {
      const found = new StatementResponsibleEntity();
      found.organizationId = organizationId;
      found.spaceId = spaceId;
      found.personId = personId;
      found.deletedAt = null;

      // найден ответственный
      repo.findOneBy.mockResolvedValue(found);

      // найдена справка, на которую назначен удаляемый ответственный
      repo.manager.existsBy.mockImplementation((cls) => Promise.resolve(cls === StatementEntity));

      // ==========================================================================

      await expect(async () => {
        await statementsResponsibleService.delete(spaceId, organizationId, personId);
      }).rejects.toThrow(StatementResponsiblesErrors.ASSIGNED_STATEMENTS);

      // ==========================================================================

      // сохранение не было вызвано
      expect(repo.save).not.toHaveBeenCalled();
    });
  });
});

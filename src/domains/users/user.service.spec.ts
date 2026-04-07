import { HttpModule } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';

import { MailService } from '../../mail/mail.service';
import { makeEntity } from '../../shared/tests/make-entity';
import { MockedRepository, mockRepository } from '../../shared/tests/mock-repository';
import { InvitationEntity } from '../invitations/entities/invitation.entity';
import { PersonEntity } from '../people/entities/person.entity';
import { PeopleService } from '../people/people.service';

import { UserEntity } from './entities/user.entity';
import { IPermissions } from './permissions/permission.types';
import {
  EMPLOYEE_DEFAULT_PERMISSIONS,
  HR_DEFAULT_PERMISSIONS,
} from './permissions/permissions.constants';
import { TokensService } from './password-tokens.service';
import { UserErrors, UserRole } from './users.constants';
import { UsersService } from './users.service';
import { checkPermission } from './users.utils';

describe('[UsersService]: Работа с пользователями', () => {
  let usersService: UsersService;
  let repo: MockedRepository<UserEntity>;

  beforeEach(async () => {
    repo = mockRepository<UserEntity>();

    const module: TestingModule = await Test.createTestingModule({
      imports: [HttpModule],
      providers: [
        ConfigService,
        UsersService,
        {
          provide: getRepositoryToken(UserEntity),
          useValue: repo,
        },
        {
          provide: MailService,
          useValue: {},
        },
        {
          provide: TokensService,
          useValue: {},
        },
        {
          provide: PeopleService,
          useValue: {
            findById: jest.fn(),
          },
        },
      ],
    }).compile();

    usersService = module.get<UsersService>(UsersService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('[setPermissions]: Сохранение доступов', () => {
    it('должен сохранить доступы', async () => {
      const newUserId = randomUUID();
      const permissions = EMPLOYEE_DEFAULT_PERMISSIONS;

      repo.findOne.mockImplementation(async (_cls) => {
        return {
          id: newUserId,
          personId: randomUUID(),
        };
      });
      await usersService.setUserPermissions(newUserId, { permissions });

      expect(repo.save).toHaveBeenCalledTimes(1);
      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          id: newUserId,
          permissions,
        }),
      );
    });

    it('должен вернуть ошибку - нет прав у пользователя', async () => {
      const newUserId = randomUUID();
      const permissions: IPermissions = EMPLOYEE_DEFAULT_PERMISSIONS;

      repo.findOne.mockImplementation(async (_cls) => {
        return {
          id: newUserId,
        };
      });

      await expect(async () => {
        await usersService.setUserPermissions(newUserId, { permissions });
      }).rejects.toThrow();

      expect(repo.save).not.toHaveBeenCalled();
    });

    it('должен вернуть ошибку - пользователь не найден', async () => {
      const newUserId = randomUUID();
      const permissions: IPermissions = EMPLOYEE_DEFAULT_PERMISSIONS;

      repo.findOne.mockImplementation(async (_cls) => {
        return null;
      });

      await expect(async () => {
        await usersService.setUserPermissions(newUserId, { permissions });
      }).rejects.toThrow(UserErrors.NOT_FOUND);

      expect(repo.save).not.toHaveBeenCalled();
    });
  });

  describe('[registerHiringCandidate]: Регистрация кандидата по приглашению', () => {
    it('должен выбросить ошибку - приглашение не найдено', async () => {
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(null);

      await expect(() =>
        usersService.registerHiringCandidate(randomUUID(), 'login@test.com', 'pass'),
      ).rejects.toThrow(UserErrors.INVITATION_NOT_FOUND);
    });

    it('должен выбросить ошибку - приглашение уже принято', async () => {
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(
        makeEntity(InvitationEntity, { acceptedAt: new Date(), hiringProcess: {} } as any),
      );

      await expect(() =>
        usersService.registerHiringCandidate(randomUUID(), 'login@test.com', 'pass'),
      ).rejects.toThrow(UserErrors.INVITATION_ACCEPTED);
    });

    it('должен выбросить ошибку - процесс трудоустройства не найден', async () => {
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(
        makeEntity(InvitationEntity, { acceptedAt: null, hiringProcess: null } as any),
      );

      await expect(() =>
        usersService.registerHiringCandidate(randomUUID(), 'login@test.com', 'pass'),
      ).rejects.toThrow(UserErrors.PROCESS_NOT_FOUND);
    });

    it('должен выбросить ошибку - кандидат не найден', async () => {
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(
        makeEntity(InvitationEntity, {
          acceptedAt: null,
          hiringProcess: { candidate: null },
        } as any),
      );

      await expect(() =>
        usersService.registerHiringCandidate(randomUUID(), 'login@test.com', 'pass'),
      ).rejects.toThrow('Кандидат не найден');
    });

    it('должен выбросить ошибку - пользователь уже создан', async () => {
      const tx = repo.manager.getTransactionManager();
      tx.findOne.mockResolvedValue(
        makeEntity(InvitationEntity, {
          acceptedAt: null,
          hiringProcess: { candidate: { user: makeEntity(UserEntity, {}) } },
        } as any),
      );

      await expect(() =>
        usersService.registerHiringCandidate(randomUUID(), 'login@test.com', 'pass'),
      ).rejects.toThrow('Пользователь уже создан');
    });

    it('должен создать нового пользователя и принять приглашение', async () => {
      const tx = repo.manager.getTransactionManager();
      const invitationId = randomUUID();
      const candidateId = randomUUID();
      const login = 'new@test.com';

      const invitation = makeEntity(InvitationEntity, {
        id: invitationId,
        acceptedAt: null,
        hiringProcess: {
          spaceId: randomUUID(),
          candidateId,
          candidate: { id: candidateId, user: null, email: 'cand@test.com' },
        },
      } as any);

      const savedUser = makeEntity(UserEntity, { login });

      jest.spyOn(usersService, 'getPasswordHash').mockResolvedValue('hashed');
      tx.findOne.mockResolvedValue(invitation);
      tx.create.mockImplementation((_cls: any, data: any) => data);
      tx.save.mockImplementation(async (entity: any) => {
        if (entity?.login === login) return savedUser;
        return entity;
      });

      const result = await usersService.registerHiringCandidate(invitationId, login, 'pass');

      expect(result).toBe(savedUser);
      expect(tx.create).toHaveBeenCalledWith(
        UserEntity,
        expect.objectContaining({
          login,
          isActive: true,
          role: UserRole.EMPLOYEE,
          permissions: EMPLOYEE_DEFAULT_PERMISSIONS,
        }),
      );
      expect(tx.save).toHaveBeenCalledWith(
        expect.objectContaining({ acceptedAt: expect.any(Date) }),
      );
    });

    it('должен использовать существующего пользователя при совпадении ИНН и СНИЛС', async () => {
      const tx = repo.manager.getTransactionManager();
      const invitationId = randomUUID();
      const candidateId = randomUUID();
      const existingUser = makeEntity(UserEntity, {});

      const invitation = makeEntity(InvitationEntity, {
        id: invitationId,
        acceptedAt: null,
        hiringProcess: {
          spaceId: randomUUID(),
          candidateId,
          candidate: {
            id: candidateId,
            user: null,
            inn: '123456789012',
            snils: '12345678901',
            email: 'cand@test.com',
          },
        },
      } as any);

      jest.spyOn(usersService, 'getPasswordHash').mockResolvedValue('hashed');
      tx.findOne.mockImplementation(async (cls: any) => {
        if (cls === PersonEntity) return makeEntity(PersonEntity, { user: existingUser } as any);
        return invitation;
      });
      tx.update.mockResolvedValue({});
      tx.save.mockImplementation(async (entity: any) => entity);

      const result = await usersService.registerHiringCandidate(
        invitationId,
        'login@test.com',
        'pass',
      );

      expect(result).toBe(existingUser);
      expect(tx.update).toHaveBeenCalledWith(
        UserEntity,
        { id: existingUser.id },
        { hiringCandidateId: candidateId },
      );
      expect(tx.create).not.toHaveBeenCalled();
    });
  });

  describe('Проверка доступа', () => {
    it('Тестирование функции проверки наличия доступа', () => {
      const permissions: IPermissions = HR_DEFAULT_PERMISSIONS;

      expect(checkPermission('documents', permissions)).toBe(true);
      expect(checkPermission('hr.documents.view', permissions)).toBe(true);
      expect(checkPermission('hr.employees.permissions', permissions)).toBe(false);

      expect(checkPermission('hr.settings.integrations', permissions)).toBe(false);
      expect(checkPermission('hr.settings.templates', permissions)).toBe(false);
      expect(checkPermission('hr.poas', permissions)).toBe(true);
    });
  });
});

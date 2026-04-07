import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';

import { MailService } from '../../mail/mail.service';
import { makeEntity } from '../../shared/tests/make-entity';
import {
  createMockEntityManager,
  MockedRepository,
  mockRepository,
} from '../../shared/tests/mock-repository';
import { SmsService } from '../../sms/sms.service';
import {
  HiringProcessEntity,
  NotifyChannel,
} from '../hiring/process/entities/hiring-process.entity';
import { PersonEntity } from '../people/entities/person.entity';

import { InvitationEntity, InvitationType } from './entities/invitation.entity';
import { InvitationsErrors } from './invitations.constants';
import { InvitationsService } from './invitations.service';

const FRONTEND_HOST = 'http://localhost:3000';

describe('[InvitationsService]: сервис приглашений', () => {
  let service: InvitationsService;
  let repo: MockedRepository<InvitationEntity>;
  let smsService: jest.Mocked<SmsService>;
  let mailService: jest.Mocked<MailService>;

  beforeEach(async () => {
    repo = mockRepository<InvitationEntity>();

    smsService = { sendSMS: jest.fn().mockResolvedValue(undefined) } as any;
    mailService = { sendMail: jest.fn().mockResolvedValue(undefined) } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InvitationsService,
        { provide: getRepositoryToken(InvitationEntity), useValue: repo },
        { provide: ConfigService, useValue: { get: jest.fn().mockReturnValue(FRONTEND_HOST) } },
        { provide: SmsService, useValue: smsService },
        { provide: MailService, useValue: mailService },
      ],
    }).compile();

    service = module.get<InvitationsService>(InvitationsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('[inviteHiringCandidate]: Приглашение кандидата на найм', () => {
    const buildHiringProcess = (
      notifyChannel: NotifyChannel,
      candidate: Partial<{ phoneNumber: string; email: string }>,
    ) =>
      makeEntity(HiringProcessEntity, {
        notifyChannel,
        candidate: candidate as any,
      });

    it('Должен выбросить BadRequestException, если SMS-канал и не заполнен номер телефона', async () => {
      const em = createMockEntityManager();
      const invitation = makeEntity(InvitationEntity, { id: randomUUID() });
      (em.create as jest.Mock).mockReturnValue(invitation);
      (em.save as jest.Mock).mockResolvedValue(invitation);

      const hiringProcess = buildHiringProcess(NotifyChannel.SMS, { phoneNumber: '' });

      await expect(service.inviteHiringCandidate(hiringProcess, em as any)).rejects.toThrow(
        new BadRequestException(InvitationsErrors.PHONE_NOT_FILLED),
      );
      expect(smsService.sendSMS).not.toHaveBeenCalled();
    });

    it('Должен выбросить BadRequestException, если EMAIL-канал и не заполнена почта', async () => {
      const em = createMockEntityManager();
      const invitation = makeEntity(InvitationEntity, { id: randomUUID() });
      (em.create as jest.Mock).mockReturnValue(invitation);
      (em.save as jest.Mock).mockResolvedValue(invitation);

      const hiringProcess = buildHiringProcess(NotifyChannel.EMAIL, { email: '' });

      await expect(service.inviteHiringCandidate(hiringProcess, em as any)).rejects.toThrow(
        new BadRequestException(InvitationsErrors.EMAIL_NOT_FILLED),
      );
      expect(mailService.sendMail).not.toHaveBeenCalled();
    });

    it('Должен отправить SMS при SMS-канале', async () => {
      const em = createMockEntityManager();
      const invitationId = randomUUID();
      const invitation = makeEntity(InvitationEntity, { id: invitationId });
      (em.create as jest.Mock).mockReturnValue(invitation);
      (em.save as jest.Mock).mockResolvedValue(invitation);

      const hiringProcess = buildHiringProcess(NotifyChannel.SMS, { phoneNumber: '+79991234567' });

      await service.inviteHiringCandidate(hiringProcess, em as any);

      expect(em.save).toHaveBeenCalledTimes(1);
      expect(smsService.sendSMS).toHaveBeenCalledWith(
        '+79991234567',
        expect.stringContaining(`${FRONTEND_HOST}/hiring/invitation/${invitationId}`),
      );
      expect(mailService.sendMail).not.toHaveBeenCalled();
    });

    it('Должен отправить email при EMAIL-канале', async () => {
      const em = createMockEntityManager();
      const invitationId = randomUUID();
      const invitation = makeEntity(InvitationEntity, { id: invitationId });
      (em.create as jest.Mock).mockReturnValue(invitation);
      (em.save as jest.Mock).mockResolvedValue(invitation);

      const hiringProcess = buildHiringProcess(NotifyChannel.EMAIL, { email: 'test@example.com' });

      await service.inviteHiringCandidate(hiringProcess, em as any);

      expect(em.save).toHaveBeenCalledTimes(1);
      expect(mailService.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'test@example.com',
          subject: 'Трудоустройство в КЭДО',
          text: expect.stringContaining(`${FRONTEND_HOST}/hiring/invitation/${invitationId}`),
        }),
      );
      expect(smsService.sendSMS).not.toHaveBeenCalled();
    });
  });

  describe('[invitePersons]: Приглашение сотрудников', () => {
    const spaceId = randomUUID();

    it('Должен выбросить BadRequestException, если SMS-тип и у персоны нет номера телефона', async () => {
      const person = makeEntity(PersonEntity, { phoneNumber: '' });
      repo.manager.find.mockResolvedValue([person]);
      repo.manager.create.mockReturnValue(makeEntity(InvitationEntity));
      repo.manager.save.mockResolvedValue(makeEntity(InvitationEntity));

      await expect(service.invitePersons(spaceId, [person.id], InvitationType.SMS)).rejects.toThrow(
        new BadRequestException(InvitationsErrors.PHONE_NOT_FILLED),
      );

      expect(smsService.sendSMS).not.toHaveBeenCalled();
    });

    it('Должен выбросить BadRequestException, если EMAIL-тип и у персоны нет почты', async () => {
      const person = makeEntity(PersonEntity, { email: '' });
      repo.manager.find.mockResolvedValue([person]);
      repo.manager.create.mockReturnValue(makeEntity(InvitationEntity));
      repo.manager.save.mockResolvedValue(makeEntity(InvitationEntity));

      await expect(
        service.invitePersons(spaceId, [person.id], InvitationType.EMAIL),
      ).rejects.toThrow(new BadRequestException(InvitationsErrors.EMAIL_NOT_FILLED));

      expect(mailService.sendMail).not.toHaveBeenCalled();
    });

    it('Должен отправить SMS каждой персоне при SMS-типе', async () => {
      const persons = [
        makeEntity(PersonEntity, { phoneNumber: '+79991111111' }),
        makeEntity(PersonEntity, { phoneNumber: '+79992222222' }),
      ];
      const invitations = persons.map(() => makeEntity(InvitationEntity, { id: randomUUID() }));

      repo.manager.find.mockResolvedValue(persons);
      repo.manager.create.mockReturnValueOnce(invitations[0]).mockReturnValueOnce(invitations[1]);
      repo.manager.save.mockResolvedValueOnce(invitations[0]).mockResolvedValueOnce(invitations[1]);

      await service.invitePersons(
        spaceId,
        persons.map((p) => p.id),
        InvitationType.SMS,
      );

      expect(smsService.sendSMS).toHaveBeenCalledTimes(2);
      expect(smsService.sendSMS).toHaveBeenCalledWith(
        '+79991111111',
        expect.stringContaining(`${FRONTEND_HOST}/invite/${spaceId}/${invitations[0].id}`),
      );
      expect(smsService.sendSMS).toHaveBeenCalledWith(
        '+79992222222',
        expect.stringContaining(`${FRONTEND_HOST}/invite/${spaceId}/${invitations[1].id}`),
      );
      expect(mailService.sendMail).not.toHaveBeenCalled();
    });

    it('Должен отправить email каждой персоне при EMAIL-типе', async () => {
      const persons = [
        makeEntity(PersonEntity, { email: 'a@example.com' }),
        makeEntity(PersonEntity, { email: 'b@example.com' }),
      ];
      const invitations = persons.map(() => makeEntity(InvitationEntity, { id: randomUUID() }));

      repo.manager.find.mockResolvedValue(persons);
      repo.manager.create.mockReturnValueOnce(invitations[0]).mockReturnValueOnce(invitations[1]);
      repo.manager.save.mockResolvedValueOnce(invitations[0]).mockResolvedValueOnce(invitations[1]);

      await service.invitePersons(
        spaceId,
        persons.map((p) => p.id),
        InvitationType.EMAIL,
      );

      expect(mailService.sendMail).toHaveBeenCalledTimes(2);
      expect(mailService.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({ to: 'a@example.com' }),
      );
      expect(mailService.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({ to: 'b@example.com' }),
      );
      expect(smsService.sendSMS).not.toHaveBeenCalled();
    });
  });
});

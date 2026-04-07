import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Repository } from 'typeorm';

import { MailService } from '../../mail/mail.service';
import { SmsService } from '../../sms/sms.service';
import {
  HiringProcessEntity,
  NotifyChannel,
} from '../hiring/process/entities/hiring-process.entity';
import { PersonEntity } from '../people/entities/person.entity';

import { InvitationEntity, InvitationType } from './entities/invitation.entity';
import { InvitationsErrors } from './invitations.constants';

@Injectable()
export class InvitationsService {
  constructor(
    private configService: ConfigService,
    private smsService: SmsService,
    private mailService: MailService,
    @InjectRepository(InvitationEntity) private repo: Repository<InvitationEntity>,
  ) {}

  async inviteHiringCandidate(hiringProcess: HiringProcessEntity, em: EntityManager) {
    const type =
      hiringProcess.notifyChannel === NotifyChannel.EMAIL
        ? InvitationType.EMAIL
        : InvitationType.SMS;

    const invitation = await em.save(
      em.create(InvitationEntity, {
        type,
        hiringProcessId: hiringProcess.id,
      }),
    );

    const link = `${this.configService.get<string>('FRONTEND_HOST')!}/hiring/invitation/${invitation.id}`;

    if (type === InvitationType.SMS) {
      if (!hiringProcess.candidate!.phoneNumber) {
        throw new BadRequestException(InvitationsErrors.PHONE_NOT_FILLED);
      }

      await this.smsService.sendSMS(
        hiringProcess.candidate!.phoneNumber,
        `Перейдите по ссылке для регистрации и начала процесса трудоустройства:\n${link}`,
      );
    } else {
      if (!hiringProcess.candidate!.email) {
        throw new BadRequestException(InvitationsErrors.EMAIL_NOT_FILLED);
      }

      await this.mailService.sendMail({
        to: hiringProcess.candidate!.email,
        subject: 'Трудоустройство в КЭДО',
        text: `Перейдите по ссылке для регистрации и начала процесса трудоустройства:\n${link}`,
      });
    }
  }

  async invitePersons(spaceId: string, personsIds: string[], type: InvitationType) {
    return await this.repo.manager.transaction(async (em) => {
      const persons = await em.find(PersonEntity, {
        where: { id: In(personsIds) },
      });

      for (const person of persons) {
        const invitation = await em.save(
          em.create(InvitationEntity, {
            type,
            personId: person.id,
          }),
        );

        const link = `${this.configService.get<string>('FRONTEND_HOST')!}/invite/${spaceId}/${invitation.id}`;

        if (type === InvitationType.SMS) {
          if (!person.phoneNumber) {
            throw new BadRequestException(InvitationsErrors.PHONE_NOT_FILLED);
          }

          await this.smsService.sendSMS(
            person.phoneNumber,
            `Перейдите по ссылке для создания аккаунта: ${link}`,
          );
        } else {
          if (!person.email) {
            throw new BadRequestException(InvitationsErrors.EMAIL_NOT_FILLED);
          }

          await this.mailService.sendMail({
            to: person.email,
            subject: 'Создание аккаунта в КЭДО',
            text: `Перейдите по ссылке для создания аккаунта: ${link}`,
          });
        }
      }
    });
  }
}

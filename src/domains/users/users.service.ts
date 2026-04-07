import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcrypt';
import { EntityManager, IsNull, Not, Repository } from 'typeorm';
import { FindOptionsRelations } from 'typeorm/find-options/FindOptionsRelations';

import { MailService } from '../../mail/mail.service';
import { generateUserPassword } from '../../shared/lib/utils';
import { InvitationEntity } from '../invitations/entities/invitation.entity';
import { PersonEntity } from '../people/entities/person.entity';
import { PeopleService } from '../people/people.service';

import { CreateAccountDto } from './dto/create-account.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { SetUserPermissionsDto } from './dto/set-persmissions.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ChangePasswordToken } from './entities/password-token.entity';
import { UserEntity } from './entities/user.entity';
import {
  ADMIN_DEFAULT_PERMISSIONS,
  EMPLOYEE_DEFAULT_PERMISSIONS,
  UserRolePermissions,
} from './permissions/permissions.constants';
import { UsersListItem } from './responses/users-list.response';
import { TokensService } from './password-tokens.service';
import { UserErrors, UserRole } from './users.constants';

@Injectable()
export class UsersService {
  constructor(
    private configService: ConfigService,
    @InjectRepository(UserEntity) private repo: Repository<UserEntity>,
    private mailService: MailService,
    private tokensService: TokensService,
    private peopleService: PeopleService,
  ) {}

  async getPasswordHash(password: string) {
    const rounds = this.configService.get<number>('SALT_ROUNDS') as number;
    return await bcrypt.hash(password, rounds);
  }

  async getCurrentUser(login: string) {
    const user = await this.findByLogin(login, {
      space: {
        integration: true,
      },
      person: {
        employees: {
          organization: true,
          position: true,
          department: true,
        },
        nqesCertificates: true,
      },
      hiringCandidate: {
        hiringProcess: true,
        nqesCertificates: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException();
    }
    const hiringProcess = user.hiringCandidate?.hiringProcess;
    const isHiringProcessActive = !!hiringProcess && !hiringProcess.finishedAt;

    return {
      space: user.space,
      firstName: user.person?.firstName ?? user.hiringCandidate?.firstName,
      lastName: user.person?.lastName ?? user.hiringCandidate?.lastName,
      patronymic: user.person?.patronymic ?? user.hiringCandidate?.patronymic,
      login: user.login,
      id: user.id,
      personId: user.personId,
      isActive: user.isActive,
      activeHiringProcessId: isHiringProcessActive ? hiringProcess.id : null,
      role: user.role,
      employees: user.person?.employees ?? [],
      nqesCertificates:
        user.person?.nqesCertificates ?? user.hiringCandidate?.nqesCertificates ?? [],
      phoneNumber: user.person?.phoneNumber ?? user.hiringCandidate?.phoneNumber,
      email: user.person?.email ?? user.hiringCandidate?.email,
      permissions: user.permissions,
    };
  }

  async createAsAdmin(dto: CreateUserDto, em: EntityManager) {
    const password = await this.getPasswordHash(dto.password);

    let user = em.create(UserEntity, {
      login: dto.login,
      password,
      isActive: true,
      personId: dto.personId,
      spaceId: dto.spaceId,
      role: UserRole.ADMIN,
      permissions: ADMIN_DEFAULT_PERMISSIONS,
    });

    user = await em.save(user);

    return user;
  }

  async findByLogin(login: string, relations?: FindOptionsRelations<UserEntity>) {
    return this.repo.findOne({
      where: { login },
      relations: relations,
    });
  }

  async findBySpaceId(spaceId: string, includeCandidates?: boolean) {
    const users = await this.repo
      .createQueryBuilder('u')
      .where('u.spaceId = :spaceId', { spaceId })
      .andWhere('u.isActive = true')
      .andWhere('u.personId IS NOT NULL')
      .leftJoin('u.person', 'p')
      .select('u.id', 'id')
      .addSelect('u.role', 'role')
      .addSelect('p.id', 'personId')
      .addSelect('p.firstName', 'firstName')
      .addSelect('p.lastName', 'lastName')
      .addSelect('p.patronymic', 'patronymic')
      .getRawMany<UsersListItem>();

    if (!includeCandidates) {
      return users;
    }

    const candidates = await this.repo
      .createQueryBuilder('u')
      .where('u.spaceId = :spaceId', { spaceId })
      .andWhere('u.isActive = true')
      .andWhere('u.hiringCandidateId IS NOT NULL')
      .andWhere('u.personId IS NULL')
      .leftJoin('u.hiringCandidate', 'hc')
      .select('u.id', 'id')
      .addSelect('u.role', 'role')
      .addSelect('hc.id', 'personId')
      .addSelect('hc.firstName', 'firstName')
      .addSelect('hc.lastName', 'lastName')
      .addSelect('hc.patronymic', 'patronymic')
      .getRawMany<UsersListItem>();

    return candidates.concat(users);
  }

  async findHRBySpaceId(spaceId: string) {
    return this.repo
      .createQueryBuilder('u')
      .where('u.spaceId = :spaceId', { spaceId })
      .andWhere('u.personId IS NOT NULL')
      .andWhere('u.isActive = true')
      .andWhere('u.role = :role', { role: UserRole.HR })
      .leftJoin('u.person', 'p')
      .select('u.id', 'id')
      .addSelect('u.role', 'role')
      .addSelect('p.id', 'personId')
      .addSelect('p.firstName', 'firstName')
      .addSelect('p.lastName', 'lastName')
      .addSelect('p.patronymic', 'patronymic')
      .getRawMany<UsersListItem>();
  }

  async findManagersBySpaceId(spaceId: string) {
    return this.repo
      .createQueryBuilder('u')
      .where('u.spaceId = :spaceId', { spaceId })
      .andWhere('u.personId IS NOT NULL')
      .andWhere('u.isActive = true')
      .andWhere('u.role = :role', { role: UserRole.MANAGER })
      .leftJoin('u.person', 'p')
      .select('u.id', 'id')
      .addSelect('u.role', 'role')
      .addSelect('p.id', 'personId')
      .addSelect('p.firstName', 'firstName')
      .addSelect('p.lastName', 'lastName')
      .addSelect('p.patronymic', 'patronymic')
      .getRawMany<UsersListItem>();
  }

  async createAccount(spaceId: string, dto: CreateAccountDto) {
    return this.repo.manager.transaction(async (em) => {
      const person = await em.findOneBy(PersonEntity, { id: dto.personId });
      if (!person) throw new BadRequestException('Person not exist');
      if (!person.email) throw new BadRequestException('Нет почтового адреса');

      const isAlreadyCreated = await em.findOneBy(UserEntity, { personId: dto.personId, spaceId });
      if (isAlreadyCreated) throw new BadRequestException('Пользователь уже существует');

      const { loginExists } = await this.checkLoginExists(spaceId, dto.login);
      if (loginExists) throw new BadRequestException('Логин уже используется');

      return em.save(
        em.create(UserEntity, {
          login: dto.login,
          password: await this.getPasswordHash(dto.password),
          isActive: true,
          personId: dto.personId,
          spaceId,
          permissions: EMPLOYEE_DEFAULT_PERMISSIONS,
        }),
      );
    });
  }

  async update(spaceId: string, id: string, dto: UpdateUserDto) {
    const user = await this.repo.findOneBy({ id, spaceId });
    if (!user) throw new NotFoundException();

    if (dto.password) {
      dto.password = await this.getPasswordHash(dto.password);
    }
    const newUser = this.repo.merge(user, dto);
    if (dto.role) {
      newUser.permissions = UserRolePermissions[dto.role];
    }

    return await this.repo.save(newUser);
  }

  async checkLoginExists(spaceId: string, login: string) {
    const loginExists = await this.repo.exists({ where: { login, spaceId } });
    return { loginExists };
  }

  async sendPasswordResetLink(login: string) {
    const user = await this.repo.findOne({
      where: { login },
      relations: {
        person: true,
        hiringCandidate: true,
      },
    });
    if (!user) throw new NotFoundException(UserErrors.LOGIN_NOT_FOUND);
    const email = user.person?.email ?? user.hiringCandidate?.email;
    if (!email) {
      throw new BadRequestException('У пользователя не заполнен адрес электронной почты');
    }
    const passwordToken = await this.tokensService.generateToken(login);
    const link = `${this.configService.get<string>('FRONTEND_HOST')!}/reset-password/${passwordToken.id}`;
    const emailSendResult = await this.mailService.sendMail({
      to: email,
      subject: 'Восстановление пароля в КЭДО',
      text: `Для восстановления пароля перейдите по ссылке:\n\n${link}`,
    });
    if (!emailSendResult) {
      throw new NotFoundException(UserErrors.EMAIL_ERROR);
    }
  }

  async checkToken(tokenId: string) {
    const passwordToken = await this.tokensService.getToken(tokenId);
    if (await this.tokensService.checkTokenValid(passwordToken)) {
      return { active: true };
    } else {
      throw new BadRequestException(UserErrors.INCORRECT_LINK);
    }
  }

  async resetPassword(token: string, password: string) {
    return this.repo.manager.transaction(async (em) => {
      const passwordToken = await em.findOne(ChangePasswordToken, {
        where: {
          id: token,
        },
      });
      if (!passwordToken) throw new BadRequestException(UserErrors.INCORRECT_LINK);
      if (await this.tokensService.checkTokenValid(passwordToken)) {
        passwordToken.isActive = false;
        await em.save(ChangePasswordToken, passwordToken);
        const user = await em.findOne(UserEntity, {
          where: { login: passwordToken?.login },
        });
        if (!user) throw new BadRequestException(UserErrors.NOT_FOUND);

        user.password = await this.getPasswordHash(password);
        em.save(user);
      }
    });
  }

  async sendNewPassword(currentUser: UserEntity, userId: string) {
    if (currentUser.role !== UserRole.ADMIN) throw new BadRequestException();

    const user = await this.repo.manager.findOne(UserEntity, {
      where: { id: userId },
    });

    if (!user) throw new NotFoundException(UserErrors.NOT_FOUND);

    const newPassword = generateUserPassword();
    user.password = await this.getPasswordHash(newPassword);

    const emailSendResult = await this.mailService.sendMail({
      to: user.login,
      subject: 'Восстановление пароля в КЭДО',
      text: `Ваш пароль был сброшен администратором. \n\n` + `Новый пароль: ${newPassword}`,
    });

    if (!emailSendResult) {
      throw new NotFoundException(UserErrors.EMAIL_ERROR);
    }
    await this.repo.manager.save(user);
  }

  async registerHiringCandidate(invitationId: string, login: string, password: string) {
    return this.repo.manager.transaction(async (em) => {
      const invitation = await em.findOne(InvitationEntity, {
        where: { id: invitationId },
        relations: {
          hiringProcess: {
            candidate: {
              user: true,
            },
          },
        },
      });
      if (!invitation) throw new BadRequestException(UserErrors.INVITATION_NOT_FOUND);
      if (invitation.acceptedAt) throw new BadRequestException(UserErrors.INVITATION_ACCEPTED);
      if (!invitation.hiringProcess) {
        throw new BadRequestException(UserErrors.PROCESS_NOT_FOUND);
      }

      const hiringProcess = invitation.hiringProcess;

      if (!hiringProcess.candidate) throw new BadRequestException('Кандидат не найден');
      if (hiringProcess.candidate.user) throw new BadRequestException('Пользователь уже создан');

      let savedUser: UserEntity | null = null;
      if (hiringProcess.candidate.inn && hiringProcess.candidate.snils) {
        const savedPerson = await em.findOne(PersonEntity, {
          where: {
            externalId: Not(IsNull()),
            inn: hiringProcess.candidate.inn,
            snils: hiringProcess.candidate.snils,
            spaceId: hiringProcess.spaceId,
          },
          relations: {
            user: true,
          },
        });
        if (savedPerson?.user) {
          savedUser = savedPerson.user;
          await em.update(
            UserEntity,
            { id: savedUser.id },
            { hiringCandidateId: hiringProcess.candidateId },
          );
        }
      }

      if (!savedUser) {
        const user = em.create(UserEntity, {
          login: login,
          password: await this.getPasswordHash(password),
          isActive: true,
          spaceId: hiringProcess.spaceId,
          role: UserRole.EMPLOYEE,
          hiringCandidateId: hiringProcess.candidateId,
          email: hiringProcess.candidate.email,
          permissions: EMPLOYEE_DEFAULT_PERMISSIONS,
        });
        savedUser = await em.save(user);
      }

      invitation.acceptedAt = new Date();
      await em.save(invitation);

      hiringProcess.candidate.user = savedUser;
      await em.save(hiringProcess);

      return savedUser;
    });
  }

  async setUserPermissions(userId: string, dto: SetUserPermissionsDto) {
    const user = await this.repo.findOne({
      where: { id: userId },
    });

    if (!user) throw new NotFoundException(UserErrors.NOT_FOUND);
    if (!user.personId) throw new NotFoundException(UserErrors.PERSON_NOT_FOUND);
    user.permissions = dto.permissions;
    await this.repo.save(user);
    const person = await this.peopleService.findById(user.spaceId, user.personId);

    return person;
  }
}

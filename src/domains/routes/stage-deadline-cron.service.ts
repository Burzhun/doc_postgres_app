import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Not, Repository } from 'typeorm';

import { MailService } from '../../mail/mail.service';
import { formatDate } from '../../shared/lib/dates';
import { isDocumentEntity } from '../../shared/lib/typeguards';
import { ApplicationEntity } from '../applications/entities/application.entity';
import { DocumentEntity } from '../documents/entities/document.entity';
import { StageActionType } from '../routes-templates/entities/stage-template.entity';

import { StageEntity } from './entities/stage.entity';

const ACTION_TYPE_LABELS: Record<StageActionType, string> = {
  [StageActionType.SIGNING]: 'Подписание',
  [StageActionType.APPROVING]: 'Согласование',
  [StageActionType.PROCESSING]: 'Обработка',
  [StageActionType.RECEIVING]: 'Просмотр',
  [StageActionType.REVIEW]: 'Ознакомление',
};

@Injectable()
export class StageDeadlineCronService {
  private readonly logger = new Logger(StageDeadlineCronService.name);

  constructor(
    @InjectRepository(StageEntity)
    private readonly stagesRepo: Repository<StageEntity>,

    private readonly mailService: MailService,
    private readonly configService: ConfigService,
  ) {}

  @Cron('0 0 7 * * *')
  async checkDeadlines(): Promise<void> {
    const notificationsEnabled = this.configService.get('ROUTE_NOTIFICATIONS_ENABLED');
    if (notificationsEnabled === 'false') return;

    const frontendHost = this.configService.get<string>('FRONTEND_HOST') ?? '';

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrowStart = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);

    const stages = await this.stagesRepo.find({
      where: {
        deadlineAt: Not(IsNull()),
        completedAt: IsNull(),
        rejectedAt: IsNull(),
        startedAt: Not(IsNull()),
      },
      relations: {
        participants: {
          user: {
            person: true,
            hiringCandidate: true,
          },
        },
        route: {
          document: {
            documentType: true,
          },
          application: {
            applicationType: true,
          },
        },
      },
    });

    for (const stage of stages) {
      const deadlineAt = stage.deadlineAt!;
      const entity = stage.route?.document ?? stage.route?.application;
      if (!entity) continue;

      const isDocument = isDocumentEntity(entity as DocumentEntity | ApplicationEntity);
      const link = `${frontendHost}/${isDocument ? 'documents' : 'applications'}/${entity.id}`;
      const documentTitle = this.buildDocumentTitle(entity as DocumentEntity | ApplicationEntity);
      const actionLabel = ACTION_TYPE_LABELS[stage.actionType] ?? stage.actionType;

      const isDeadlineToday = deadlineAt >= todayStart && deadlineAt < tomorrowStart;
      const isOverdue = deadlineAt < todayStart;

      // Напоминание в день дедлайна
      if (isDeadlineToday && stage.deadlineNotifiedAt == null) {
        await this.sendDeadlineReminder(stage, actionLabel, documentTitle, deadlineAt, link);
        stage.deadlineNotifiedAt = now;
        await this.stagesRepo.save(stage);
      }

      // Ежедневное уведомление о просрочке
      if (isOverdue && (stage.overdueNotifiedAt == null || stage.overdueNotifiedAt < todayStart)) {
        const daysOverdue = Math.floor(
          (todayStart.getTime() - deadlineAt.getTime()) / (24 * 60 * 60 * 1000),
        );
        await this.sendOverdueNotification(stage, actionLabel, documentTitle, daysOverdue, link);
        stage.overdueNotifiedAt = now;
        await this.stagesRepo.save(stage);
      }
    }
  }

  private buildDocumentTitle(entity: DocumentEntity | ApplicationEntity): string {
    if (isDocumentEntity(entity)) {
      const doc = entity as DocumentEntity;
      const typeName = (doc as any).documentType?.name ?? '';
      const number = (doc as any).number ? `№${(doc as any).number}` : '';
      const date = (doc as any).date ? `от ${formatDate((doc as any).date)}` : '';
      return [typeName, number, date].filter(Boolean).join(' ');
    } else {
      const app = entity as ApplicationEntity;
      const typeName = (app as any).applicationType?.name ?? '';
      const date = (app as any).date ? `от ${formatDate((app as any).date)}` : '';
      return [typeName, date].filter(Boolean).join(' ');
    }
  }

  private async sendDeadlineReminder(
    stage: StageEntity,
    actionLabel: string,
    documentTitle: string,
    deadlineAt: Date,
    link: string,
  ): Promise<void> {
    const subject = `Сегодня истекает срок: ${actionLabel} — ${documentTitle}`;
    const text =
      `${actionLabel} — ${documentTitle}\n` +
      `Дедлайн: ${formatDate(deadlineAt)}\n\n` +
      `Ссылка: ${link}`;

    for (const p of stage.participants) {
      const email = p.user?.person?.email || p.user?.hiringCandidate?.email;
      if (email) {
        this.mailService.sendMail({ to: email, subject, text });
      }
    }
  }

  private async sendOverdueNotification(
    stage: StageEntity,
    actionLabel: string,
    documentTitle: string,
    daysOverdue: number,
    link: string,
  ): Promise<void> {
    const subject = `Просрочено: ${actionLabel} — ${documentTitle}`;
    const daysLabel = daysOverdue === 1 ? 'день' : daysOverdue < 5 ? 'дня' : 'дней';
    const text =
      `${actionLabel} — ${documentTitle}\n` +
      `Просрочено на ${daysOverdue} ${daysLabel}\n\n` +
      `Ссылка: ${link}`;

    for (const p of stage.participants) {
      const email = p.user?.person?.email || p.user?.hiringCandidate?.email;
      if (email) {
        this.mailService.sendMail({ to: email, subject, text });
      }
    }
  }
}

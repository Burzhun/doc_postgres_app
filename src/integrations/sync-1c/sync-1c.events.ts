import { ApplicationEntity } from 'src/domains/applications/entities/application.entity';
import { EmployeeEntity } from 'src/domains/employees/entities/employee.entity';

import { Sync1cEventEntity } from './entities/sync-1c-event.entity';

const sync1cEvents = {
  document: {
    rejected: 'document.rejected',
    completed: 'document.completed',
  },
  application: {
    completed: 'application.completed',
  },
};

export class Sync1cEventBase extends Sync1cEventEntity {
  constructor(data: { type: string; spaceId: string; payload?: Record<string, any> }) {
    super();
    this.type = data.type;
    this.spaceId = data.spaceId;
    this.payload = data.payload ?? null;
  }
}

export class Sync1cEventDocumentRejected extends Sync1cEventBase {
  constructor(spaceId: string, id: string, reason: string) {
    super({
      type: sync1cEvents.document.rejected,
      spaceId,
      payload: {
        id,
        reason,
      },
    });
  }
}

export class Sync1cEventDocumentCompleted extends Sync1cEventBase {
  constructor(spaceId: string, id: string) {
    super({
      type: sync1cEvents.document.completed,
      spaceId,
      payload: {
        id,
      },
    });
  }
}

export class Sync1cEventApplicationCompleted extends Sync1cEventBase {
  constructor(application: ApplicationEntity, employee: EmployeeEntity) {
    super({
      type: sync1cEvents.application.completed,
      spaceId: application.spaceId,
      payload: {
        id: application.id,
        date: application.date,
        notice: application.notice,
        applicationType: {
          id: application.applicationType?.id ?? null,
          name: application.applicationType?.name ?? null,
          category: application.applicationType?.category ?? null,
          attachmentsMode: application.applicationType?.attachmentsMode ?? null,
          attachmentsHint: application.applicationType?.attachmentsHint ?? null,
          mintrudDocumentType: {
            id: application.applicationType?.mintrudDocumentType?.id ?? null,
            code: application.applicationType?.mintrudDocumentType?.code ?? null,
            name: application.applicationType?.mintrudDocumentType?.name ?? null,
          },
          routeTemplateId: application.applicationType?.routeTemplateId ?? null,
        },
        employee: {
          id: employee.externalId,
          departmentId: employee.department?.externalId ?? null,
          organizationId: employee.organization?.externalId ?? null,
          personId: employee.person.externalId ?? null,
        },
        fields: application.templateFields
          ? Object.fromEntries(application.templateFields.map((t) => [t.key, t.value]))
          : {},
        fileId: application.fileId,
        printFormFileId: application.printFormFileId,
        attachmentsFilesIds: application.attachments?.map((at) => at.id) ?? [],
        comlpetedAt: application.flowCompletedAt,
        createdAt: application.createdAt,
      },
    });
  }
}

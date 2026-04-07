import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

/**
 * Рекурсивно извлекает только ключи с boolean значениями из вложенного объекта permissions.
 */
type ExtractBooleanKeys<T> = {
  [K in keyof T]: T[K] extends boolean
    ? K
    : T[K] extends Record<string, unknown>
      ? ExtractBooleanKeys<T[K]>
      : never;
}[keyof T];

export type PermissionKey = ExtractBooleanKeys<IPermissions>;

export interface IPermissions {
  documents: boolean;
  applications: boolean;
  statements: boolean;
  colleagues: boolean;
  hr: {
    'hr.documents': {
      'hr.documents.view': boolean;
      'hr.documents.work': boolean;
      'hr.documents.delete': boolean;
      'hr.documents.annulment': boolean;
    };
    'hr.applications': boolean;
    'hr.statements': boolean;
    'hr.employees': {
      'hr.employees.view': boolean;
      'hr.employees.add': boolean;
      'hr.employees.invite': boolean;
      'hr.employees.billing-statements': boolean;
      'hr.employees.documents-attachment': boolean;
      'hr.employees.nqes-issue': boolean;
      'hr.employees.permissions': boolean;
      'hr.employees.dismiss': boolean;
    };
    'hr.hiring': boolean;
    'hr.handbooks': {
      'hr.handbooks.organizations': boolean;
      'hr.handbooks.departments': boolean;
      'hr.handbooks.positions': boolean;
      'hr.handbooks.applications-types': boolean;
      'hr.handbooks.documents-types': boolean;
      'hr.handbooks.routes-templates': boolean;
      'hr.handbooks.statements-types': boolean;
      'hr.handbooks.statements-responsible': boolean;
    };
    'hr.absences': {
      'hr.absences.view': boolean;
      'hr.absences.work': boolean;
    };
    'hr.poas': boolean;
    'hr.folders': {
      'hr.folders.work': boolean;
      'hr.folders.delete': boolean;
    };
    'hr.settings': {
      'hr.settings.integrations': boolean;
      'hr.settings.templates': boolean;
      'hr.settings.hiring': boolean;
    };
  };
}
export class HrDocumentsDto {
  @ApiProperty()
  @Expose()
  'hr.documents.view': boolean;

  @ApiProperty()
  @Expose()
  'hr.documents.work': boolean;

  @ApiProperty()
  @Expose()
  'hr.documents.delete': boolean;

  @ApiProperty()
  @Expose()
  'hr.documents.annulment': boolean;
}

export class HrEmployeesDto {
  @ApiProperty()
  @Expose()
  'hr.employees.view': boolean;

  @ApiProperty()
  @Expose()
  'hr.employees.add': boolean;

  @ApiProperty()
  @Expose()
  'hr.employees.invite': boolean;

  @ApiProperty()
  @Expose()
  'hr.employees.billing-statements': boolean;

  @ApiProperty()
  @Expose()
  'hr.employees.documents-attachment': boolean;

  @ApiProperty()
  @Expose()
  'hr.employees.nqes-issue': boolean;

  @ApiProperty()
  @Expose()
  'hr.employees.permissions': boolean;

  @ApiProperty()
  @Expose()
  'hr.employees.dismiss': boolean;
}

export class HrAbsencesDto {
  @ApiProperty()
  @Expose()
  'hr.absences.view': boolean;

  @ApiProperty()
  @Expose()
  'hr.absences.work': boolean;
}

export class HrHandbooksDto {
  @ApiProperty()
  @Expose()
  'hr.handbooks.organizations': boolean;

  @ApiProperty()
  @Expose()
  'hr.handbooks.departments': boolean;

  @ApiProperty()
  @Expose()
  'hr.handbooks.positions': boolean;

  @ApiProperty()
  @Expose()
  'hr.handbooks.applications-types': boolean;

  @ApiProperty()
  @Expose()
  'hr.handbooks.documents-types': boolean;

  @ApiProperty()
  @Expose()
  'hr.handbooks.routes-templates': boolean;

  @ApiProperty()
  @Expose()
  'hr.handbooks.statements-types': boolean;

  @ApiProperty()
  @Expose()
  'hr.handbooks.statements-responsible': boolean;
}

export class HrSettingsDto {
  @ApiProperty()
  @Expose()
  'hr.settings.integrations': boolean;

  @ApiProperty()
  @Expose()
  'hr.settings.templates': boolean;

  @ApiProperty()
  @Expose()
  'hr.settings.hiring': boolean;
}

export class HrFoldersDto {
  @ApiProperty()
  @Expose()
  'hr.folders.work': boolean;

  @ApiProperty()
  @Expose()
  'hr.folders.delete': boolean;
}

export class HrPermissionsDto {
  @ApiProperty({ type: () => HrDocumentsDto })
  @Expose()
  @Type(() => HrDocumentsDto)
  'hr.documents': HrDocumentsDto;

  @ApiProperty()
  @Expose()
  'hr.applications': boolean;

  @ApiProperty()
  @Expose()
  'hr.statements': boolean;

  @ApiProperty({ type: () => HrEmployeesDto })
  @Expose()
  @Type(() => HrEmployeesDto)
  'hr.employees': HrEmployeesDto;

  @ApiProperty({ name: 'hr.hiring' })
  @Expose()
  'hr.hiring': boolean;

  @ApiProperty({ type: () => HrHandbooksDto })
  @Expose()
  @Type(() => HrHandbooksDto)
  'hr.handbooks': HrHandbooksDto;

  @ApiProperty({ type: () => HrAbsencesDto })
  @Expose()
  @Type(() => HrAbsencesDto)
  'hr.absences': HrAbsencesDto;

  @ApiProperty({ name: 'hr.poas' })
  @Expose()
  'hr.poas': boolean;

  @ApiProperty({ type: () => HrFoldersDto })
  @Expose()
  @Type(() => HrFoldersDto)
  'hr.folders': HrFoldersDto;

  @ApiProperty({ type: () => HrSettingsDto })
  @Expose()
  @Type(() => HrSettingsDto)
  'hr.settings': HrSettingsDto;
}

export class UserPermissionFieldResponse {
  @ApiProperty()
  @Expose()
  documents: boolean;

  @ApiProperty()
  @Expose()
  applications: boolean;

  @ApiProperty()
  @Expose()
  statements: boolean;

  @ApiProperty()
  @Expose()
  colleagues: boolean;

  @ApiProperty({ type: () => HrPermissionsDto })
  @Expose()
  @Type(() => HrPermissionsDto)
  hr: HrPermissionsDto;
}

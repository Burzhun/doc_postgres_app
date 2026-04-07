import { UserRole } from '../users.constants';

import { IPermissions } from './permission.types';

export const ADMIN_DEFAULT_PERMISSIONS: IPermissions = {
  documents: true,
  applications: true,
  statements: true,
  colleagues: true,
  hr: {
    'hr.documents': {
      'hr.documents.view': true,
      'hr.documents.work': true,
      'hr.documents.delete': true,
      'hr.documents.annulment': true,
    },
    'hr.applications': true,
    'hr.statements': true,
    'hr.employees': {
      'hr.employees.view': true,
      'hr.employees.add': true,
      'hr.employees.invite': true,
      'hr.employees.billing-statements': true,
      'hr.employees.documents-attachment': true,
      'hr.employees.nqes-issue': true,
      'hr.employees.permissions': true,
      'hr.employees.dismiss': true,
    },
    'hr.hiring': true,
    'hr.handbooks': {
      'hr.handbooks.organizations': true,
      'hr.handbooks.departments': true,
      'hr.handbooks.positions': true,
      'hr.handbooks.applications-types': true,
      'hr.handbooks.documents-types': true,
      'hr.handbooks.routes-templates': true,
      'hr.handbooks.statements-types': true,
      'hr.handbooks.statements-responsible': true,
    },
    'hr.poas': true,
    'hr.folders': {
      'hr.folders.work': true,
      'hr.folders.delete': true,
    },
    'hr.settings': {
      'hr.settings.integrations': true,
      'hr.settings.templates': true,
      'hr.settings.hiring': true,
    },
    'hr.absences': {
      'hr.absences.view': true,
      'hr.absences.work': true,
    },
  },
};

export const EMPLOYEE_DEFAULT_PERMISSIONS: IPermissions = {
  documents: true,
  applications: true,
  statements: true,
  colleagues: true,
  hr: {
    'hr.documents': {
      'hr.documents.view': false,
      'hr.documents.work': false,
      'hr.documents.delete': false,
      'hr.documents.annulment': false,
    },
    'hr.applications': false,
    'hr.statements': false,
    'hr.employees': {
      'hr.employees.view': false,
      'hr.employees.add': false,
      'hr.employees.invite': false,
      'hr.employees.billing-statements': false,
      'hr.employees.documents-attachment': false,
      'hr.employees.nqes-issue': false,
      'hr.employees.permissions': false,
      'hr.employees.dismiss': false,
    },
    'hr.hiring': false,
    'hr.handbooks': {
      'hr.handbooks.organizations': false,
      'hr.handbooks.departments': false,
      'hr.handbooks.positions': false,
      'hr.handbooks.applications-types': false,
      'hr.handbooks.documents-types': false,
      'hr.handbooks.routes-templates': false,
      'hr.handbooks.statements-types': false,
      'hr.handbooks.statements-responsible': false,
    },
    'hr.poas': false,
    'hr.folders': {
      'hr.folders.work': false,
      'hr.folders.delete': false,
    },
    'hr.settings': {
      'hr.settings.integrations': false,
      'hr.settings.templates': false,
      'hr.settings.hiring': false,
    },
    'hr.absences': {
      'hr.absences.view': false,
      'hr.absences.work': false,
    },
  },
};

export const HR_DEFAULT_PERMISSIONS: IPermissions = {
  documents: true,
  applications: true,
  statements: true,
  colleagues: true,
  hr: {
    'hr.documents': {
      'hr.documents.view': true,
      'hr.documents.work': true,
      'hr.documents.delete': false,
      'hr.documents.annulment': false,
    },
    'hr.applications': true,
    'hr.statements': true,
    'hr.employees': {
      'hr.employees.view': true,
      'hr.employees.add': true,
      'hr.employees.invite': true,
      'hr.employees.billing-statements': true,
      'hr.employees.documents-attachment': true,
      'hr.employees.nqes-issue': true,
      'hr.employees.permissions': false,
      'hr.employees.dismiss': true,
    },
    'hr.hiring': true,
    'hr.handbooks': {
      'hr.handbooks.organizations': true,
      'hr.handbooks.departments': true,
      'hr.handbooks.positions': true,
      'hr.handbooks.applications-types': true,
      'hr.handbooks.documents-types': true,
      'hr.handbooks.routes-templates': true,
      'hr.handbooks.statements-types': true,
      'hr.handbooks.statements-responsible': true,
    },
    'hr.poas': true,
    'hr.folders': {
      'hr.folders.work': true,
      'hr.folders.delete': true,
    },
    'hr.settings': {
      'hr.settings.integrations': false,
      'hr.settings.templates': false,
      'hr.settings.hiring': false,
    },
    'hr.absences': {
      'hr.absences.view': true,
      'hr.absences.work': true,
    },
  },
};

export const MANAGER_DEFAULT_PERMISSIONS: IPermissions = {
  documents: true,
  applications: true,
  statements: true,
  colleagues: true,
  hr: {
    'hr.documents': {
      'hr.documents.view': true,
      'hr.documents.work': false,
      'hr.documents.delete': false,
      'hr.documents.annulment': false,
    },
    'hr.applications': true,
    'hr.statements': true,
    'hr.employees': {
      'hr.employees.view': true,
      'hr.employees.add': false,
      'hr.employees.invite': false,
      'hr.employees.billing-statements': false,
      'hr.employees.documents-attachment': false,
      'hr.employees.nqes-issue': false,
      'hr.employees.permissions': false,
      'hr.employees.dismiss': false,
    },
    'hr.hiring': true,
    'hr.handbooks': {
      'hr.handbooks.organizations': false,
      'hr.handbooks.departments': false,
      'hr.handbooks.positions': false,
      'hr.handbooks.applications-types': false,
      'hr.handbooks.documents-types': false,
      'hr.handbooks.routes-templates': false,
      'hr.handbooks.statements-types': false,
      'hr.handbooks.statements-responsible': false,
    },
    'hr.poas': false,
    'hr.folders': {
      'hr.folders.work': false,
      'hr.folders.delete': false,
    },
    'hr.settings': {
      'hr.settings.integrations': false,
      'hr.settings.templates': false,
      'hr.settings.hiring': false,
    },
    'hr.absences': {
      'hr.absences.view': true,
      'hr.absences.work': false,
    },
  },
};

export const UserRolePermissions = {
  [UserRole.EMPLOYEE]: EMPLOYEE_DEFAULT_PERMISSIONS,
  [UserRole.HR]: HR_DEFAULT_PERMISSIONS,
  [UserRole.MANAGER]: MANAGER_DEFAULT_PERMISSIONS,
  [UserRole.ADMIN]: ADMIN_DEFAULT_PERMISSIONS,
};

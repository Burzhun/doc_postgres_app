import { AbsenceType } from '../absences.constants';

export interface IFindAllAbsencesParams {
  spaceId: string;
  employeeId?: string;
  departmentId?: string;
  dateFrom?: string;
  dateTo?: string;
  type?: AbsenceType;
  limit?: number;
  offset?: number;
}

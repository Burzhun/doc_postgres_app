export interface IFindAllEmployeesParams {
  spaceId: string;
  organizationId?: string;
  departmentId?: string;
  positionId?: string;
  status?: 'ACTIVE' | 'DISMISSED';
  documentNumber?: string;
  name?: string;
  personId?: string;
  limit?: number;
  offset?: number;
}

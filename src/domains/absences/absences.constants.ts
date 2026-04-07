export enum AbsenceType {
  VACATION = 'VACATION',
  SICK_LEAVE = 'SICK_LEAVE',
  DAY_OFF = 'DAY_OFF',
  BUSINESS_TRIP = 'BUSINESS_TRIP',
  UNAUTHORIZED = 'UNAUTHORIZED',
  OTHER = 'OTHER',
}

export const AbsenceErrors = {
  NOT_FOUND: 'Отсутствие не найдено',
  DATE_RANGE_INVALID: 'Дата начала должна быть не позже даты окончания',
  PERIOD_OVERLAP: 'У сотрудника уже есть отсутствие с пересекающимся периодом',
  CREATED_BY_EMPLOYEE_NOT_FOUND: 'Не найден сотрудник создающий запись',
};

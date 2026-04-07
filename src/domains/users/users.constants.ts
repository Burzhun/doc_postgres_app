export const UserErrors = {
  NOT_FOUND: 'Пользователь с такой почтой не найден',
  PERSON_NOT_FOUND: 'Данные пользователя не найдены',
  LOGIN_NOT_FOUND: 'Пользователь с таким логином не найден',
  INVITATION_NOT_FOUND: 'Приглашение не найдено',
  PROCESS_NOT_FOUND: 'Процесс трудоустойства не найден',
  INCORRECT_LINK: 'Недействительная ссылка',
  EMAIL_ERROR: 'При отправке письма произошла ошибка. Попробуйте позднее.',
  INVITATION_ACCEPTED: 'Приглашение уже принято',
  INCORRECT_RIGHTS: 'Недостаточно прав на изменение доступов',
};

export enum UserRole {
  EMPLOYEE = 'EMPLOYEE',
  HR = 'HR',
  MANAGER = 'MANAGER',
  ADMIN = 'ADMIN',
}

export const getFullName = <
  T extends { firstName: string; lastName: string; patronymic: string | null },
>(
  obj: T,
  short: boolean = false,
) =>
  `${obj.lastName} ${short ? `${obj.lastName.at(0)}.` : obj.firstName}${obj.patronymic ? ` ${short ? `${obj.patronymic.at(0)}.` : obj.patronymic}` : ''}`;

export const beautifySnils = (input: string): string =>
  input
    ? `${input.slice(0, 3)}-${input.slice(3, 6)}-${input.slice(6, 9)} ${input.slice(9)}`
    : input;

import { ValidationArguments } from 'class-validator';

export const UUID_VALIDATION_MESSAGE = 'требуется формат UUID';
export const UUID_VALIDATION_MESSAGE_DETAILED = (args: ValidationArguments) =>
  `требуется формат UUID, получено: ${args.value}`;

export const STRING_VALIDATION_MESSAGE = 'требуется строка';
export const EMPTY_VALIDATION_MESSAGE = 'строка не должна быть пустой';
export const ARRAY_VALIDATION_MESSAGE = 'требуется список';
export const BASE64_VALIDATION_MESSAGE = 'требуется строка в формате base64';
export const NESTED_VALIDATION_MESSAGE = 'каждый элемент в списке должен быть объектом или списком';
export const OBJECT_VALIDATION_MESSAGE = 'требуется объект';
export const MIN_LENGTH_VALIDATION_MESSAGE = (args: ValidationArguments) =>
  `минимальная длина – ${args.constraints[0]}`;
export const MAX_LENGTH_VALIDATION_MESSAGE = (args: ValidationArguments) =>
  `максимальная длина – ${args.constraints[0]}`;

export const EMAIL_VALIDATION_MESSAGE = 'некорректный формат электронной почты';
export const EMAIL_VALIDATION_MESSAGE_DETAILED = (args: ValidationArguments) =>
  'некорректный формат электронной почты, получено: ' + args.value;

export const DATE_VALIDATION_MESSAGE = 'некорректный формат даты';
export const DATE_VALIDATION_MESSAGE_DETAILED = (args: ValidationArguments) =>
  'некорректный формат даты, получено: ' + args.value;

export const BOOL_VALIDATION_MESSAGE = 'некорректный формат, ожидается true или false';
export const ARRAY_MIN_SIZE_VALIDATION_MESSAGE = (args: ValidationArguments) =>
  `минимальное кол-во элементов в списке – ${args.constraints[0]}`;
export const INT_VALIDATION_MESSAGE = 'ожидается целое число';
export const NUMBER_VALIDATION_MESSAGE = 'ожидается число';
export const ENUM_VALIDATION_MESSAGE = (args: ValidationArguments) =>
  `некорректное значение, должно быть одно из: ${args.constraints[1].join(', ')}`;

export const MIN_VALUE_VALIDATION_MESSAGE = (args: ValidationArguments) =>
  `минимальное значение: ${args.constraints[0]}`;
export const MAX_VALUE_VALIDATION_MESSAGE = (args: ValidationArguments) =>
  `максимальное значение: ${args.constraints[0]}`;

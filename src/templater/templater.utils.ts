import { DXT } from 'docxtemplater';

const templaterOptions: DXT.ConstructorOptions = {
  paragraphLoop: true,
  linebreaks: true,
  syntax: {
    allowUnopenedTag: false,
    allowUnclosedTag: false,
  },
  errorLogging: true,
  nullGetter: () => '',
};

/**
 * Возвращает новый объект настроек для заполнения шаблона
 * Необходимо, т. к. после заполнения оригинальный изменяется
 * и при следующем использовании отрабатывает некорректно
 */
export const getTemplaterOptions = (): DXT.ConstructorOptions => ({
  ...templaterOptions,
  delimiters: {
    start: '{',
    end: '}',
  },
});

export type TemplaterValidateResponse = { result: true } | { result: false; errors: string[] };
export type TemplaterFillResponse = { result: Buffer } | { result: null; errors: string[] };

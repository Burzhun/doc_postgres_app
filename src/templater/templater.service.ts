import { Injectable } from '@nestjs/common';
import Docxtemplater, { DXT } from 'docxtemplater';
import PizZip from 'pizzip';

import {
  getTemplaterOptions,
  type TemplaterFillResponse,
  type TemplaterValidateResponse,
} from './templater.utils';

@Injectable()
export class TemplaterService {
  private getErrorsMessages(error: unknown) {
    let errorsMessages: string[] = ['Unhandled Error'];

    if (error instanceof Error) {
      const err = error as DXT.Error;
      if (err.properties && err.properties.errors instanceof Array) {
        errorsMessages.pop();
        errorsMessages = err.properties.errors.map((e: any) => {
          return e.properties.explanation;
        });
      }
    }

    return errorsMessages;
  }

  /**
   * Проверяет, валиден ли переданный шаблон документа
   *
   * Если да, возвращает result: true, иначе result: false и список ошибок errors
   *
   * @param templateBuffer Buffer файла шаблона (.docx, .xlsx, .pptx)
   */
  validate(templateBuffer: Buffer): TemplaterValidateResponse {
    try {
      const zip = new PizZip(templateBuffer);
      const doc = new Docxtemplater(zip, getTemplaterOptions());
      doc.render();
      return { result: true };
    } catch (error) {
      return {
        result: false,
        errors: this.getErrorsMessages(error),
      };
    }
  }

  /**
   * Заменяет все поля в документе на переданные значения в fields
   *
   * Если замена прошла успешно возвращает result: Buffer,
   * иначе: result: null и список ошибок errors
   *
   * @param templateBuffer Buffer файла шаблона (.docx, .xlsx, .pptx)
   * @param fields Объект с ключами из шаблона с заменяемыми на них значениями
   */
  async fill(
    templateBuffer: Buffer,
    fields: Record<string, string | number | boolean>,
  ): Promise<TemplaterFillResponse> {
    try {
      const zip = new PizZip(templateBuffer);
      const doc = new Docxtemplater(zip, getTemplaterOptions());
      await doc.renderAsync(fields);

      return { result: doc.toBuffer() };
    } catch (error) {
      return {
        result: null,
        errors: this.getErrorsMessages(error),
      };
    }
  }
}

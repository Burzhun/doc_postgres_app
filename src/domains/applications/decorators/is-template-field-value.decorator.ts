import { ValidatorConstraint, ValidatorConstraintInterface } from 'class-validator';

@ValidatorConstraint({ name: 'isStringOrNumberOrBoolean', async: false })
export class IsTemplateFieldValue implements ValidatorConstraintInterface {
  validate(value: any): boolean {
    return (
      value === null ||
      (typeof value === 'string' && value.length > 0) ||
      typeof value === 'number' ||
      typeof value === 'boolean'
    );
  }

  defaultMessage(): string {
    return '($value) must be string, number or boolean';
  }
}

import { randomUUID } from 'crypto';
import { DeepPartial, ObjectLiteral } from 'typeorm';

export const makeEntity = <Entity extends ObjectLiteral & { id?: string }>(
  cls: new () => Entity,
  values?: DeepPartial<Entity>,
): Entity => {
  const instance = new cls();

  if (instance.hasOwnProperty('id')) {
    instance.id = randomUUID();
  }
  if (values) {
    Object.assign(instance, values);
  }

  return instance;
};

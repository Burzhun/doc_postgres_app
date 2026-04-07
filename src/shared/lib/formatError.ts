import { ValidationError } from '@nestjs/common';

export function formatValidationErrors(errors: ValidationError[]): string {
  const messages: string[] = [];

  function traverse(
    error: ValidationError,
    parentPath: string = '',
    lastKey: string | null = null,
  ): void {
    const currentKey = error.property;
    let currentPath: string;

    // Если свойство дублируется, не добавляем его повторно
    if (lastKey !== null && currentKey === lastKey) {
      currentPath = parentPath;
    } else {
      if (parentPath) {
        currentPath = /^\d+$/.test(currentKey)
          ? `${parentPath}.[${currentKey}]`
          : `${parentPath}.${currentKey}`;
      } else {
        currentPath = currentKey;
      }
    }

    if (error.constraints) {
      const constraintMessages = Object.values(error.constraints);
      messages.push(`${currentPath}: ${constraintMessages.join(', ')}`);
    }

    if (error.children && error.children.length > 0) {
      for (const child of error.children) {
        traverse(child, currentPath, currentKey);
      }
    }
  }

  errors.forEach((error) => traverse(error));
  return messages.join('; ');
}

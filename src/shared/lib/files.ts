export const formatFileName = (fileName: string): string => {
  fileName = fileName.trim();
  const parts = fileName.split('.');
  let ext: string;
  let baseParts: string[];

  if (parts.length === 1) {
    baseParts = [sanitizeBase(parts[0])];
    ext = 'txt';
  } else {
    ext = parts.pop()!;
    baseParts = parts.map(sanitizeBase);
  }

  // Обрабатываем расширение: приводим к нижнему регистру и заменяем все недопустимые символы на _
  const processedExt = ext
    .toLowerCase()
    .split('')
    .map((ch) => (/[a-z0-9]/.test(ch) ? ch : '_'))
    .join('');
  // Если после замены расширение не соответствует [a-z0-9]{3,4} (например, содержит _ или длина не 3-4), используем "pdf"
  ext = /^[a-z0-9]{3,4}$/.test(processedExt) ? processedExt : 'pdf';

  // Если какая-то базовая часть оказалась пустой, заменяем на "file" и ограничиваем длину до 250 символов
  baseParts = baseParts.map((part) => part || 'file').map((part) => part.slice(0, 250));

  return `${baseParts.join('.')}.${ext}`;
};

const sanitizeBase = (part: string): string => {
  // Все символы, не входящие в [a-zA-Zа-яА-ЯёЁ0-9_], заменяем на _
  return part.replace(/[^a-zA-Zа-яА-ЯёЁ0-9_]/g, '_');
};

export const mimeTypes = {
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pdf: 'application/pdf',
};

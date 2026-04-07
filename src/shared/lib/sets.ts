export const intersection = (arr1: string[], arr2: string[]): string[] => {
  const set2 = new Set(arr2);
  // Фильтруем первый массив, оставляя только элементы, которые есть во втором
  const result = arr1.filter((item) => set2.has(item));
  // Убираем дубли, если они могут быть
  return Array.from(new Set(result));
};

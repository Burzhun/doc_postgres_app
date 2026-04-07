export type RecursiveTree<T> = T & { childNodes: RecursiveTree<T>[] };

export const createDataTree = <T extends Record<any, any>>(
  dataset: Array<T>,
  config: { id: string; parentId: string } = { id: 'id', parentId: 'parentId' },
): Array<RecursiveTree<T>> => {
  const hashTable = Object.create(null);

  dataset.forEach((aData) => (hashTable[aData[config.id]] = { ...aData, childNodes: [] }));

  const dataTree: any[] = [];

  dataset.forEach((aData) => {
    if (aData[config.parentId])
      hashTable[aData[config.parentId]].childNodes.push(hashTable[aData[config.id]]);
    else dataTree.push(hashTable[aData[config.id]]);
  });

  return dataTree;
};

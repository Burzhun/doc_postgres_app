import { IPermissions } from './permissions/permission.types';

export const checkPermission = (path: string, permissions: IPermissions) => {
  const pathParts = path.split('.');
  let current: any = permissions;
  let i = 0;
  const currentPath: string[] = [];
  while (i < pathParts.length) {
    currentPath.push(pathParts[i]);
    const s = currentPath.join('.');
    if (s in current) {
      current = current[s as keyof typeof current];
    }
    if (typeof current === 'boolean') {
      return current;
    }
    if (!current) return false;
    i++;
  }
  return false;
};

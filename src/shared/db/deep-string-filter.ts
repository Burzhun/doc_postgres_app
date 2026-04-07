import { Brackets, SelectQueryBuilder } from 'typeorm';

export const applyDeepStringFilter = (
  query: SelectQueryBuilder<any>,
  field: string,
  searchValue: string,
) => {
  const relationParamName = `${field}Value`;
  const searchParts = searchValue.split(' ');
  if (searchParts.length === 1) {
    query.andWhere(`${field} ILIKE :value`, {
      value: `%${searchValue}%`,
    });
  } else {
    query.andWhere(
      new Brackets((qb) => {
        qb.where(`${field} ILIKE :${relationParamName}`, {
          [relationParamName]: `%${searchParts[0]}%`,
        });
        for (let i = 1; i < searchParts.length; i++) {
          const key = `${relationParamName}${i + 1}`;
          qb.andWhere(`${field} ILIKE :${key}`, {
            [key]: `%${searchParts[i]}%`,
          });
        }
      }),
    );
  }
};

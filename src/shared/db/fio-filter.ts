import { Brackets, SelectQueryBuilder } from 'typeorm';

export const applyFIOFilter = (query: SelectQueryBuilder<any>, relation: string, fio: string) => {
  const relationParamName = `${relation}Name`;

  const nameParts = fio.split(' ');
  if (nameParts.length === 1) {
    query.andWhere(
      `CONCAT(${relation}.firstName, ${relation}.lastName, ${relation}.patronymic) ILIKE :${relationParamName}`,
      {
        [relationParamName]: `%${fio}%`,
      },
    );
  } else {
    query.andWhere(
      new Brackets((qb) => {
        qb.where(
          `CONCAT(${relation}.firstName, ${relation}.lastName, ${relation}.patronymic) ILIKE :${relationParamName}Part1`,
          {
            [`${relationParamName}Part1`]: `%${nameParts[0]}%`,
          },
        );
        for (let i = 1; i < nameParts.length; i++) {
          qb.andWhere(
            `CONCAT(${relation}.firstName, ${relation}.lastName, ${relation}.patronymic) ILIKE :${relationParamName}Part${i + 1}`,
            { [`${relationParamName}Part${i + 1}`]: `%${nameParts[i]}%` },
          );
        }
      }),
    );
  }
};

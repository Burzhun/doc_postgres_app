import { MigrationInterface, QueryRunner } from 'typeorm';

import { EMPLOYEE_DEFAULT_PERMISSIONS } from '../src/domains/users/permissions/permissions.constants';

export class Migration1770196023000 implements MigrationInterface {
  name = 'Migration1770196023000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Добавляем hr.employees.dismiss = true для HR и ADMIN
    await queryRunner.query(`
      UPDATE "users"
      SET permissions = jsonb_set(
        permissions,
        '{hr,hr.employees,hr.employees.dismiss}',
        'true'
      )
      WHERE role IN ('HR', 'ADMIN')
    `);

    // Добавляем hr.employees.dismiss = false для EMPLOYEE и MANAGER
    await queryRunner.query(`
      UPDATE "users"
      SET permissions = jsonb_set(
        permissions,
        '{hr,hr.employees,hr.employees.dismiss}',
        'false'
      )
      WHERE role IN ('EMPLOYEE', 'MANAGER')
    `);

    // Обновляем DEFAULT значение колонки для новых пользователей
    await queryRunner.query(
      `ALTER TABLE "users" ALTER COLUMN "permissions" SET DEFAULT '${JSON.stringify(EMPLOYEE_DEFAULT_PERMISSIONS)}'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Удаляем hr.employees.dismiss у всех пользователей
    await queryRunner.query(`
      UPDATE "users"
      SET permissions = permissions #- '{hr,hr.employees,hr.employees.dismiss}'
    `);
  }
}

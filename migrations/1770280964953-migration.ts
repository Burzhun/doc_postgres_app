import { MigrationInterface, QueryRunner } from 'typeorm';
import { EMPLOYEE_DEFAULT_PERMISSIONS } from '../src/domains/users/permissions/permissions.constants';

export class Migration1770280964953 implements MigrationInterface {
  name = 'Migration1770280964953';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Добавляем hr.employees.invite = true для HR и ADMIN
    await queryRunner.query(`
          UPDATE "users"
          SET permissions = jsonb_set(
            permissions,
            '{hr,hr.employees,hr.employees.invite}',
            'true'
          )
          WHERE role IN ('HR', 'ADMIN')
        `);

    // Добавляем hr.employees.invite = false для EMPLOYEE и MANAGER
    await queryRunner.query(`
          UPDATE "users"
          SET permissions = jsonb_set(
            permissions,
            '{hr,hr.employees,hr.employees.invite}',
            'false'
          )
          WHERE role IN ('EMPLOYEE', 'MANAGER')
        `);

    // Добавляем hr.documents.delete = true для ADMIN
    await queryRunner.query(`
          UPDATE "users"
          SET permissions = jsonb_set(
            permissions,
            '{hr,hr.documents,hr.documents.delete}',
            'true'
          )
          WHERE role IN ('ADMIN')
        `);

    // Добавляем hr.documents.delete = false для HR, EMPLOYEE и MANAGER
    await queryRunner.query(`
          UPDATE "users"
          SET permissions = jsonb_set(
            permissions,
            '{hr,hr.documents,hr.documents.delete}',
            'false'
          )
          WHERE role IN ('HR', 'EMPLOYEE', 'MANAGER')
        `);

    // Обновляем DEFAULT значение колонки для новых пользователей
    await queryRunner.query(
      `ALTER TABLE "users" ALTER COLUMN "permissions" SET DEFAULT '${JSON.stringify(EMPLOYEE_DEFAULT_PERMISSIONS)}'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Удаляем hr.employees.invite и hr.documents.delete у всех пользователей
    await queryRunner.query(`
      UPDATE "users"
      SET permissions = permissions #- '{hr,hr.documents,hr.documents.delete}' #- '{hr,hr.employees,hr.employees.invite}'
    `);
  }
}

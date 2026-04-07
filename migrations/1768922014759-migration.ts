import { MigrationInterface, QueryRunner } from 'typeorm';
import { UserEntity } from '../src/domains/users/entities/user.entity';
import {
  HR_DEFAULT_PERMISSIONS,
  UserRolePermissions,
} from '../src/domains/users/permissions/permissions.constants';
import { UserRole } from '../src/domains/users/users.constants';

export class Migration1768922014759 implements MigrationInterface {
  name = 'Migration1768922014759';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "permissions" SET NOT NULL`);
    await queryRunner.query(
      `ALTER TABLE "users" ALTER COLUMN "permissions" SET DEFAULT '{"documents":true,"applications":true,"statements":true,"colleagues":true,"hr":{"hr.documents":{"hr.documents.view":false,"hr.documents.work":false,"hr.documents.annulment":false},"hr.applications":false,"hr.statements":false,"hr.employees":{"hr.employees.view":false,"hr.employees.add":false,"hr.employees.billing-statements":false,"hr.employees.documents-attachment":false,"hr.employees.nqes-issue":false,"hr.employees.permissions":false},"hr.hiring":false,"hr.handbooks":{"hr.handbooks.organizations":false,"hr.handbooks.departments":false,"hr.handbooks.positions":false,"hr.handbooks.applications-types":false,"hr.handbooks.documents-types":false,"hr.handbooks.routes-templates":false,"hr.handbooks.statements-types":false,"hr.handbooks.statements-responsible":false},"hr.poas":false,"hr.settings":{"hr.settings.integrations":false,"hr.settings.templates":false,"hr.settings.hiring":false}}}'`,
    );
    for (const role of Object.keys(UserRole)) {
      await queryRunner.query(
        `UPDATE "users" SET permissions='${JSON.stringify(UserRolePermissions[role as UserRole])}' where role='${role}'`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const users = await queryRunner.manager.find(UserEntity);
    for (const user of users) {
      await queryRunner.manager.update(UserEntity, { id: user.id }, { permissions: {} });
    }
    await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "permissions" DROP DEFAULT`);
    await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "permissions" DROP NOT NULL`);
  }
}

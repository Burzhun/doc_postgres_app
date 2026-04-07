import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1765891526839 implements MigrationInterface {
  name = 'Migration1765891526839';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "candidates" RENAME COLUMN "phoneNumber" TO "phone_number"`,
    );
    await queryRunner.query(
      `ALTER TABLE "candidates" RENAME COLUMN "passportSeries" TO "passport_series"`,
    );
    await queryRunner.query(
      `ALTER TABLE "candidates" RENAME COLUMN "passportNumber" TO "passport_number"`,
    );
    await queryRunner.query(
      `ALTER TABLE "candidates" RENAME COLUMN "passportIssuer" TO "passport_issuer"`,
    );
    await queryRunner.query(
      `ALTER TABLE "candidates" RENAME COLUMN "passportDepartmentCode" TO "passport_department_code"`,
    );
    await queryRunner.query(`ALTER TABLE "candidates" RENAME COLUMN "birthPlace" TO "birth_place"`);
    await queryRunner.query(`ALTER TABLE "candidates" DROP COLUMN "passportIssueDate"`);
    await queryRunner.query(`ALTER TABLE "candidates" ADD "passport_issue_date" date`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "candidates" RENAME COLUMN "phone_number" TO "phoneNumber"`,
    );
    await queryRunner.query(
      `ALTER TABLE "candidates" RENAME COLUMN "passport_series" TO "passportSeries" `,
    );
    await queryRunner.query(
      `ALTER TABLE "candidates" RENAME COLUMN "passport_number" TO "passportNumber"`,
    );
    await queryRunner.query(
      `ALTER TABLE "candidates" RENAME COLUMN "passport_issuer" TO "passportIssuer"`,
    );
    await queryRunner.query(
      `ALTER TABLE "candidates" RENAME COLUMN "passport_department_code" TO "passportDepartmentCode"`,
    );
    await queryRunner.query(`ALTER TABLE "candidates" RENAME COLUMN "birth_place" TO "birthPlace"`);
    await queryRunner.query(`ALTER TABLE "candidates" DROP COLUMN "passport_issue_date"`);
    await queryRunner.query(`ALTER TABLE "candidates" ADD "passportIssueDate" varchar(50)`);
  }
}

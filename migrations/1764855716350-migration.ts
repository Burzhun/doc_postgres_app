import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1764855716350 implements MigrationInterface {
  name = 'Migration1764855716350';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "FK_615e95e09ef20089b994801a254"`);
    await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "FK_5ed72dcd00d6e5a88c6a6ba3d18"`);
    await queryRunner.query(`ALTER TABLE "hiring_processes" DROP CONSTRAINT "hiring_process_user"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "is_hiring_candidate"`);
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" DROP CONSTRAINT "UQ_edec73dc72bd5e94d615b72d4b5"`,
    );
    await queryRunner.query(`ALTER TABLE "hiring_processes" DROP COLUMN "user_id"`);
    await queryRunner.query(`ALTER TABLE "users" ADD "hiring_candidate_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "UQ_f1c0f08ee14b1ef180c194f128b" UNIQUE ("hiring_candidate_id")`,
    );
    await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "person_id" DROP NOT NULL`);
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "users_person" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "users_hiring_candidate" FOREIGN KEY ("hiring_candidate_id") REFERENCES "candidates"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "users_space" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "users_space"`);
    await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "users_hiring_candidate"`);
    await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "users_person"`);
    await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "person_id" SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "UQ_f1c0f08ee14b1ef180c194f128b"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "hiring_candidate_id"`);
    await queryRunner.query(`ALTER TABLE "hiring_processes" ADD "user_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD CONSTRAINT "UQ_edec73dc72bd5e94d615b72d4b5" UNIQUE ("user_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD "is_hiring_candidate" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "hiring_processes" ADD CONSTRAINT "hiring_process_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "FK_5ed72dcd00d6e5a88c6a6ba3d18" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "FK_615e95e09ef20089b994801a254" FOREIGN KEY ("space_id") REFERENCES "spaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}

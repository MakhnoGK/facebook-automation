import type { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateWorkflowStatusEnums1775700000000
  implements MigrationInterface
{
  name = 'UpdateWorkflowStatusEnums1775700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."workflow_run_status_enum" RENAME TO "workflow_run_status_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."workflow_run_status_enum" AS ENUM('running', 'completed', 'budget_paused', 'error_paused', 'cancelled', 'failed')`,
    );
    await queryRunner.query(
      `ALTER TABLE "workflow_runs" ALTER COLUMN "status" TYPE "public"."workflow_run_status_enum" USING (CASE "status"::text WHEN 'success' THEN 'completed' ELSE "status"::text END)::"public"."workflow_run_status_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."workflow_run_status_enum_old"`);

    await queryRunner.query(
      `ALTER TYPE "public"."workflow_operation_status_enum" RENAME TO "workflow_operation_status_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."workflow_operation_status_enum" AS ENUM('running', 'completed', 'failed', 'cancelled')`,
    );
    await queryRunner.query(
      `ALTER TABLE "workflow_operations" ALTER COLUMN "status" TYPE "public"."workflow_operation_status_enum" USING (CASE "status"::text WHEN 'success' THEN 'completed' WHEN 'skipped' THEN 'cancelled' ELSE "status"::text END)::"public"."workflow_operation_status_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."workflow_operation_status_enum_old"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."workflow_run_status_enum" RENAME TO "workflow_run_status_enum_new"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."workflow_run_status_enum" AS ENUM('running', 'success', 'failed', 'cancelled')`,
    );
    await queryRunner.query(
      `ALTER TABLE "workflow_runs" ALTER COLUMN "status" TYPE "public"."workflow_run_status_enum" USING (CASE "status"::text WHEN 'completed' THEN 'success' WHEN 'budget_paused' THEN 'failed' WHEN 'error_paused' THEN 'failed' ELSE "status"::text END)::"public"."workflow_run_status_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."workflow_run_status_enum_new"`);

    await queryRunner.query(
      `ALTER TYPE "public"."workflow_operation_status_enum" RENAME TO "workflow_operation_status_enum_new"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."workflow_operation_status_enum" AS ENUM('success', 'skipped', 'failed')`,
    );
    await queryRunner.query(
      `ALTER TABLE "workflow_operations" ALTER COLUMN "status" TYPE "public"."workflow_operation_status_enum" USING (CASE "status"::text WHEN 'completed' THEN 'success' WHEN 'cancelled' THEN 'skipped' ELSE "status"::text END)::"public"."workflow_operation_status_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."workflow_operation_status_enum_new"`);
  }
}

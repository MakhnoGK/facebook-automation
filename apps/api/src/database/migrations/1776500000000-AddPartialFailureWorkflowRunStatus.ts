import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPartialFailureWorkflowRunStatus1776500000000
  implements MigrationInterface
{
  name = 'AddPartialFailureWorkflowRunStatus1776500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."workflow_run_status_enum" RENAME TO "workflow_run_status_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."workflow_run_status_enum" AS ENUM('running', 'completed', 'partial_failure', 'budget_paused', 'error_paused', 'cancelled', 'failed')`,
    );
    await queryRunner.query(
      `ALTER TABLE "workflow_runs" ALTER COLUMN "status" TYPE "public"."workflow_run_status_enum" USING "status"::text::"public"."workflow_run_status_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE "public"."workflow_run_status_enum_old"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."workflow_run_status_enum" RENAME TO "workflow_run_status_enum_new"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."workflow_run_status_enum" AS ENUM('running', 'completed', 'budget_paused', 'error_paused', 'cancelled', 'failed')`,
    );
    await queryRunner.query(
      `ALTER TABLE "workflow_runs" ALTER COLUMN "status" TYPE "public"."workflow_run_status_enum" USING (CASE "status"::text WHEN 'partial_failure' THEN 'failed' ELSE "status"::text END)::"public"."workflow_run_status_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE "public"."workflow_run_status_enum_new"`,
    );
  }
}

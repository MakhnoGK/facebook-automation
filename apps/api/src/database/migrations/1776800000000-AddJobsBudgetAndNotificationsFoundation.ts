import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddJobsBudgetAndNotificationsFoundation1776800000000
  implements MigrationInterface
{
  name = 'AddJobsBudgetAndNotificationsFoundation1776800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`);
    await queryRunner.query(
      `CREATE TABLE "jobs_config" ("name" character varying(100) NOT NULL, "enabled" boolean NOT NULL DEFAULT true, "frozen" boolean NOT NULL DEFAULT false, "cron_expression" character varying(100), "timeout_ms" integer, "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_52aeba5a95ca93ba1f2f22a0679" PRIMARY KEY ("name"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "job_runs" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "job_name" character varying(100) NOT NULL, "status" character varying(20) NOT NULL, "trigger_source" character varying(20) NOT NULL, "parent_run_id" uuid, "started_at" TIMESTAMP WITH TIME ZONE, "finished_at" TIMESTAMP WITH TIME ZONE, "timeout_at" TIMESTAMP WITH TIME ZONE, "error" text, "output" jsonb, "bull_job_id" character varying(100), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_17ef9a1f5d4bcd4e46a0be2c762" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_job_runs_job_name_created" ON "job_runs" ("job_name", "created_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_job_runs_status" ON "job_runs" ("status") WHERE "status" IN ('running', 'queued')`,
    );
    await queryRunner.query(
      `CREATE TABLE "job_steps" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "job_run_id" uuid NOT NULL, "step_name" character varying(100) NOT NULL, "step_order" smallint NOT NULL, "status" character varying(20) NOT NULL, "items_total" integer, "items_done" integer NOT NULL DEFAULT 0, "cursor" jsonb, "started_at" TIMESTAMP WITH TIME ZONE, "finished_at" TIMESTAMP WITH TIME ZONE, "error" text, CONSTRAINT "PK_d8bf3f9f3d6675b3af29abf8609" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_job_steps_run_id" ON "job_steps" ("job_run_id", "step_order") `,
    );
    await queryRunner.query(
      `CREATE TABLE "ai_budget_records" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "provider" character varying(50) NOT NULL, "model" character varying(100), "tokens_input" integer, "tokens_output" integer, "web_search_count" integer NOT NULL DEFAULT 0, "cost_usd" numeric(10,6) NOT NULL, "job_name" character varying(100), "job_run_id" uuid, "operation" character varying(100), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_837d302ed967cd87f0f517aef78" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_budget_provider_date" ON "ai_budget_records" ("provider", "created_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_budget_job_date" ON "ai_budget_records" ("job_name", "created_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "notification_preferences" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "event_key" character varying(100) NOT NULL, "enabled" boolean NOT NULL DEFAULT true, "quiet_hours_from" smallint, "quiet_hours_to" smallint, "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_1d95cf7a2a27130767bd779e1c4" UNIQUE ("event_key"), CONSTRAINT "PK_d6fc1ed600f8755b8172d85dc49" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "notification_logs" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "event_key" character varying(100) NOT NULL, "channel" character varying(20) NOT NULL, "status" character varying(20) NOT NULL, "dedup_key" character varying(200), "payload" jsonb, "error" text, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_8f4d46fe942c1d4ea57e10630ca" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_notif_logs_event_date" ON "notification_logs" ("event_key", "created_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_notif_logs_dedup" ON "notification_logs" ("dedup_key") WHERE "dedup_key" IS NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "job_runs" ADD CONSTRAINT "FK_13d43526ccf9f2039183f5c3073" FOREIGN KEY ("parent_run_id") REFERENCES "job_runs"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job_steps" ADD CONSTRAINT "FK_56f6cd162a902cf706eeb2e2e53" FOREIGN KEY ("job_run_id") REFERENCES "job_runs"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ai_budget_records" ADD CONSTRAINT "FK_326bde4e5d41086e5518372781e" FOREIGN KEY ("job_run_id") REFERENCES "job_runs"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "ai_budget_records" DROP CONSTRAINT "FK_326bde4e5d41086e5518372781e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job_steps" DROP CONSTRAINT "FK_56f6cd162a902cf706eeb2e2e53"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job_runs" DROP CONSTRAINT "FK_13d43526ccf9f2039183f5c3073"`,
    );
    await queryRunner.query(`DROP INDEX "public"."idx_notif_logs_dedup"`);
    await queryRunner.query(`DROP INDEX "public"."idx_notif_logs_event_date"`);
    await queryRunner.query(`DROP TABLE "notification_logs"`);
    await queryRunner.query(`DROP TABLE "notification_preferences"`);
    await queryRunner.query(`DROP INDEX "public"."idx_budget_job_date"`);
    await queryRunner.query(`DROP INDEX "public"."idx_budget_provider_date"`);
    await queryRunner.query(`DROP TABLE "ai_budget_records"`);
    await queryRunner.query(`DROP INDEX "public"."idx_job_steps_run_id"`);
    await queryRunner.query(`DROP TABLE "job_steps"`);
    await queryRunner.query(`DROP INDEX "public"."idx_job_runs_status"`);
    await queryRunner.query(`DROP INDEX "public"."idx_job_runs_job_name_created"`);
    await queryRunner.query(`DROP TABLE "job_runs"`);
    await queryRunner.query(`DROP TABLE "jobs_config"`);
  }
}

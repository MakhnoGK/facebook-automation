import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddTopicSuggestionJobRunBridge1776900000000
  implements MigrationInterface
{
  name = 'AddTopicSuggestionJobRunBridge1776900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "topic_suggestions" ADD COLUMN "job_run_id" uuid`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_topic_suggestions_job_run_id" ON "topic_suggestions" ("job_run_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "topic_suggestions" ADD CONSTRAINT "FK_topic_suggestions_job_run_id" FOREIGN KEY ("job_run_id") REFERENCES "job_runs"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "topic_suggestions" DROP CONSTRAINT "FK_topic_suggestions_job_run_id"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_topic_suggestions_job_run_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "topic_suggestions" DROP COLUMN "job_run_id"`,
    );
  }
}

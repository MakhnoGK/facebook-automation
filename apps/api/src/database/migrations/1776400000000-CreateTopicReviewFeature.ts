import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateTopicReviewFeature1776400000000
  implements MigrationInterface
{
  name = 'CreateTopicReviewFeature1776400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "vector"`);
    await queryRunner.query(
      `CREATE TYPE "public"."topic_suggestion_status" AS ENUM('pending_approval', 'approved', 'rejected', 'expired', 'generated')`,
    );
    await queryRunner.query(
      `CREATE TABLE "topic_categories" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "slug" character varying(50) NOT NULL, "name_uk" character varying(100) NOT NULL, "description" text, "prompt_hints" text, "enabled" boolean NOT NULL DEFAULT true, "suggestions_per_run" integer NOT NULL DEFAULT 4, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "CHK_topic_categories_suggestions_per_run" CHECK ("suggestions_per_run" BETWEEN 1 AND 10), CONSTRAINT "UQ_topic_categories_slug" UNIQUE ("slug"), CONSTRAINT "PK_topic_categories_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "topic_suggestions" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "category_id" uuid NOT NULL, "title_uk" character varying(300) NOT NULL, "summary_uk" text NOT NULL, "sources" jsonb NOT NULL DEFAULT '[]'::jsonb, "ai_reasoning" text, "status" "public"."topic_suggestion_status" NOT NULL DEFAULT 'pending_approval', "rejection_reason" text, "rejected_by" character varying(100), "generated_post_id" integer, "embedding" vector(1536), "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "workflow_run_id" integer, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_topic_suggestions_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_topic_suggestions_status_expires_at" ON "topic_suggestions" ("status", "expires_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_topic_suggestions_category_created_at" ON "topic_suggestions" ("category_id", "created_at" DESC) `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_topic_suggestions_category_title_active" ON "topic_suggestions" ("category_id", lower("title_uk")) WHERE "status" != 'rejected' AND "status" != 'expired'`,
    );
    await queryRunner.query(
      `ALTER TABLE "topic_suggestions" ADD CONSTRAINT "FK_topic_suggestions_category_id" FOREIGN KEY ("category_id") REFERENCES "topic_categories"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "topic_suggestions" ADD CONSTRAINT "FK_topic_suggestions_generated_post_id" FOREIGN KEY ("generated_post_id") REFERENCES "posts"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "topic_suggestions" ADD CONSTRAINT "FK_topic_suggestions_workflow_run_id" FOREIGN KEY ("workflow_run_id") REFERENCES "workflow_runs"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "posts" ADD "source_suggestion_id" uuid`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_posts_source_suggestion_id" ON "posts" ("source_suggestion_id") WHERE "source_suggestion_id" IS NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "posts" ADD CONSTRAINT "FK_posts_source_suggestion_id" FOREIGN KEY ("source_suggestion_id") REFERENCES "topic_suggestions"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "posts" DROP CONSTRAINT "FK_posts_source_suggestion_id"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_posts_source_suggestion_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "posts" DROP COLUMN "source_suggestion_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "topic_suggestions" DROP CONSTRAINT "FK_topic_suggestions_workflow_run_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "topic_suggestions" DROP CONSTRAINT "FK_topic_suggestions_generated_post_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "topic_suggestions" DROP CONSTRAINT "FK_topic_suggestions_category_id"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."UQ_topic_suggestions_category_title_active"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_topic_suggestions_category_created_at"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_topic_suggestions_status_expires_at"`,
    );
    await queryRunner.query(`DROP TABLE "topic_suggestions"`);
    await queryRunner.query(`DROP TABLE "topic_categories"`);
    await queryRunner.query(`DROP TYPE "public"."topic_suggestion_status"`);
  }
}

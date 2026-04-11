import type { MigrationInterface, QueryRunner } from "typeorm";

export class CreateInitialSchema1775298347968 implements MigrationInterface {
    name = 'CreateInitialSchema1775298347968'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."workflow_operation_status_enum" AS ENUM('success', 'skipped', 'failed')`);
        await queryRunner.query(`CREATE TABLE "workflow_operations" ("id" SERIAL NOT NULL, "workflow_run_id" integer NOT NULL, "operation" character varying NOT NULL, "status" "public"."workflow_operation_status_enum" NOT NULL, "input_snapshot" jsonb, "output_snapshot" jsonb, "error_details" jsonb, "cost_usd" numeric(10,6), "started_at" TIMESTAMP WITH TIME ZONE NOT NULL, "finished_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_6f7882331a60e9a3a850f433465" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."workflow_run_status_enum" AS ENUM('running', 'success', 'failed', 'cancelled')`);
        await queryRunner.query(`CREATE TABLE "workflow_runs" ("id" SERIAL NOT NULL, "run_id" character varying NOT NULL, "workflow_name" character varying NOT NULL, "status" "public"."workflow_run_status_enum" NOT NULL, "started_at" TIMESTAMP WITH TIME ZONE NOT NULL, "finished_at" TIMESTAMP WITH TIME ZONE, "cancelled_at" TIMESTAMP WITH TIME ZONE, "cancel_reason" text, "resume_token" character varying, "context" jsonb, CONSTRAINT "UQ_f8435c0e8ad83486d21b1339b5b" UNIQUE ("run_id"), CONSTRAINT "UQ_933783ad4d2dce8b8b91d35b717" UNIQUE ("resume_token"), CONSTRAINT "PK_eea9f8d0a660b3f48114c313233" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_workflow_runs_status" ON "workflow_runs" ("status") `);
        await queryRunner.query(`CREATE TYPE "public"."api_provider_enum" AS ENUM('anthropic', 'openai')`);
        await queryRunner.query(`CREATE TYPE "public"."api_usage_operation_enum" AS ENUM('rewrite', 'score', 'image', 'reply', 'classify')`);
        await queryRunner.query(`CREATE TABLE "api_usage" ("id" SERIAL NOT NULL, "provider" "public"."api_provider_enum" NOT NULL, "model" character varying NOT NULL, "operation" "public"."api_usage_operation_enum" NOT NULL, "input_tokens" integer, "output_tokens" integer, "cost_usd" numeric(10,6) NOT NULL, "post_id" integer, "workflow_run_id" character varying, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_41ae86fbe940afcecd47221edb9" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_api_usage_workflow_run_id" ON "api_usage" ("workflow_run_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_api_usage_created_at" ON "api_usage" ("created_at") `);
        await queryRunner.query(`CREATE INDEX "IDX_api_usage_provider" ON "api_usage" ("provider") `);
        await queryRunner.query(`CREATE TABLE "post_analytics" ("id" SERIAL NOT NULL, "post_id" integer NOT NULL, "collected_at" TIMESTAMP WITH TIME ZONE NOT NULL, "reach" integer NOT NULL, "impressions" integer NOT NULL, "reactions" integer NOT NULL, "reactions_like" integer NOT NULL, "reactions_love" integer NOT NULL, "reactions_wow" integer NOT NULL, "comments" integer NOT NULL, "shares" integer NOT NULL, "engagement_rate" numeric(6,4) NOT NULL, CONSTRAINT "PK_421771f55c623cd4f6103828196" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_post_analytics_collected_at" ON "post_analytics" ("collected_at") `);
        await queryRunner.query(`CREATE INDEX "IDX_post_analytics_post_id" ON "post_analytics" ("post_id") `);
        await queryRunner.query(`CREATE TYPE "public"."comment_status_enum" AS ENUM('pending', 'draft', 'approved', 'replied', 'dismissed')`);
        await queryRunner.query(`CREATE TYPE "public"."comment_category_enum" AS ENUM('question', 'positive', 'negative', 'spam', 'other')`);
        await queryRunner.query(`CREATE TABLE "comments" ("id" SERIAL NOT NULL, "fb_comment_id" character varying NOT NULL, "post_id" integer NOT NULL, "author_name" character varying NOT NULL, "author_fb_id" character varying NOT NULL, "content" text NOT NULL, "status" "public"."comment_status_enum" NOT NULL, "category" "public"."comment_category_enum" NOT NULL, "category_confidence" numeric(4,3), "category_reason" character varying, "draft_reply" text, "fb_reply_id" character varying, "replied_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "fb_created_at" TIMESTAMP WITH TIME ZONE NOT NULL, CONSTRAINT "UQ_74b27f5c14047bd168b2b9f627c" UNIQUE ("fb_comment_id"), CONSTRAINT "PK_8bf68bc960f2b69e818bdb90dcb" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_comments_post_id" ON "comments" ("post_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_comments_category" ON "comments" ("category") `);
        await queryRunner.query(`CREATE INDEX "IDX_comments_status" ON "comments" ("status") `);
        await queryRunner.query(`CREATE TYPE "public"."post_source_name_enum" AS ENUM('arxiv', 'hackernews', 'reddit')`);
        await queryRunner.query(`CREATE TYPE "public"."post_status_enum" AS ENUM('pending', 'processing', 'review', 'approved', 'rejected', 'published', 'failed')`);
        await queryRunner.query(`CREATE TYPE "public"."facebook_post_status_enum" AS ENUM('published', 'fb_rejected', 'fb_error', 'fb_failed')`);
        await queryRunner.query(`CREATE TABLE "posts" ("id" SERIAL NOT NULL, "source_url" character varying NOT NULL, "source_title" character varying NOT NULL, "source_name" "public"."post_source_name_enum" NOT NULL, "raw_content" text NOT NULL, "generated_text" text, "image_url" character varying, "image_prompt" text, "status" "public"."post_status_enum" NOT NULL, "scorer_score" numeric(4,2), "scorer_recommendation" character varying, "scorer_dimensions" jsonb, "scorer_reasoning" text, "scorer_improvement" text, "suggested_for_groups" boolean NOT NULL DEFAULT false, "fb_post_id" character varying, "fb_status" "public"."facebook_post_status_enum", "scheduled_at" TIMESTAMP WITH TIME ZONE, "published_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_67cfd452d11d31903d8d739cbfb" UNIQUE ("source_url"), CONSTRAINT "PK_2829ac61eff60fcec60d7274b9e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_posts_fb_post_id" ON "posts" ("fb_post_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_posts_source_name" ON "posts" ("source_name") `);
        await queryRunner.query(`CREATE INDEX "IDX_posts_created_at" ON "posts" ("created_at") `);
        await queryRunner.query(`CREATE INDEX "IDX_posts_status" ON "posts" ("status") `);
        await queryRunner.query(`ALTER TABLE "workflow_operations" ADD CONSTRAINT "FK_2f77d1aa611abb01ad4f41ba94b" FOREIGN KEY ("workflow_run_id") REFERENCES "workflow_runs"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "api_usage" ADD CONSTRAINT "FK_a890035c9ea22c1b78758289740" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "post_analytics" ADD CONSTRAINT "FK_a2c0806ff92792cd95311c53ff6" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "comments" ADD CONSTRAINT "FK_259bf9825d9d198608d1b46b0b5" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "comments" DROP CONSTRAINT "FK_259bf9825d9d198608d1b46b0b5"`);
        await queryRunner.query(`ALTER TABLE "post_analytics" DROP CONSTRAINT "FK_a2c0806ff92792cd95311c53ff6"`);
        await queryRunner.query(`ALTER TABLE "api_usage" DROP CONSTRAINT "FK_a890035c9ea22c1b78758289740"`);
        await queryRunner.query(`ALTER TABLE "workflow_operations" DROP CONSTRAINT "FK_2f77d1aa611abb01ad4f41ba94b"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_posts_status"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_posts_created_at"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_posts_source_name"`);
        await queryRunner.query(`DROP INDEX "public"."UQ_posts_fb_post_id"`);
        await queryRunner.query(`DROP TABLE "posts"`);
        await queryRunner.query(`DROP TYPE "public"."facebook_post_status_enum"`);
        await queryRunner.query(`DROP TYPE "public"."post_status_enum"`);
        await queryRunner.query(`DROP TYPE "public"."post_source_name_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_comments_status"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_comments_category"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_comments_post_id"`);
        await queryRunner.query(`DROP TABLE "comments"`);
        await queryRunner.query(`DROP TYPE "public"."comment_category_enum"`);
        await queryRunner.query(`DROP TYPE "public"."comment_status_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_post_analytics_post_id"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_post_analytics_collected_at"`);
        await queryRunner.query(`DROP TABLE "post_analytics"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_api_usage_provider"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_api_usage_created_at"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_api_usage_workflow_run_id"`);
        await queryRunner.query(`DROP TABLE "api_usage"`);
        await queryRunner.query(`DROP TYPE "public"."api_usage_operation_enum"`);
        await queryRunner.query(`DROP TYPE "public"."api_provider_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_workflow_runs_status"`);
        await queryRunner.query(`DROP TABLE "workflow_runs"`);
        await queryRunner.query(`DROP TYPE "public"."workflow_run_status_enum"`);
        await queryRunner.query(`DROP TABLE "workflow_operations"`);
        await queryRunner.query(`DROP TYPE "public"."workflow_operation_status_enum"`);
    }

}

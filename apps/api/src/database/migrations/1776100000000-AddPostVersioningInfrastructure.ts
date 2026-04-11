import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPostVersioningInfrastructure1776100000000
  implements MigrationInterface
{
  name = 'AddPostVersioningInfrastructure1776100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`);
    await queryRunner.query(
      `ALTER TABLE "posts" ADD "created_by" character varying(32) NOT NULL DEFAULT 'automated'`,
    );
    await queryRunner.query(
      `ALTER TABLE "posts" ADD "sources" jsonb NOT NULL DEFAULT '[]'::jsonb`,
    );
    await queryRunner.query(
      `CREATE TABLE "post_content_versions" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "post_id" integer NOT NULL, "text_content" text NOT NULL, "image_prompt" text, "score" jsonb, "scorer_suggestions" text, "created_by" character varying(32) NOT NULL, "is_active" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_post_content_versions_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_post_content_versions_post_id" ON "post_content_versions" ("post_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_post_content_versions_active_post" ON "post_content_versions" ("post_id") WHERE "is_active" = true`,
    );
    await queryRunner.query(
      `CREATE TABLE "post_images" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "post_id" integer NOT NULL, "url" text NOT NULL, "storage_path" text, "prompt_used" text, "source" character varying(32) NOT NULL, "is_active" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_post_images_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_post_images_post_id" ON "post_images" ("post_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_post_images_active_post" ON "post_images" ("post_id") WHERE "is_active" = true`,
    );
    await queryRunner.query(
      `ALTER TABLE "post_content_versions" ADD CONSTRAINT "FK_post_content_versions_post_id" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "post_images" ADD CONSTRAINT "FK_post_images_post_id" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "post_images" DROP CONSTRAINT "FK_post_images_post_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "post_content_versions" DROP CONSTRAINT "FK_post_content_versions_post_id"`,
    );
    await queryRunner.query(`DROP INDEX "public"."UQ_post_images_active_post"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_post_images_post_id"`);
    await queryRunner.query(`DROP TABLE "post_images"`);
    await queryRunner.query(
      `DROP INDEX "public"."UQ_post_content_versions_active_post"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_post_content_versions_post_id"`,
    );
    await queryRunner.query(`DROP TABLE "post_content_versions"`);
    await queryRunner.query(`ALTER TABLE "posts" DROP COLUMN "sources"`);
    await queryRunner.query(`ALTER TABLE "posts" DROP COLUMN "created_by"`);
  }
}

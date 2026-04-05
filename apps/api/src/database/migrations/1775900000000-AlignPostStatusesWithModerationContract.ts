import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AlignPostStatusesWithModerationContract1775900000000
  implements MigrationInterface
{
  name = 'AlignPostStatusesWithModerationContract1775900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."post_status_enum" RENAME TO "post_status_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."post_status_enum" AS ENUM('draft', 'generated', 'scored', 'pending_review', 'approved', 'rejected', 'published', 'fb_failed', 'fb_rejected')`,
    );
    await queryRunner.query(
      `ALTER TABLE "posts" ALTER COLUMN "status" TYPE "public"."post_status_enum" USING (CASE "status"::text WHEN 'pending' THEN 'draft' WHEN 'processing' THEN 'draft' WHEN 'review' THEN 'pending_review' WHEN 'failed' THEN 'fb_failed' ELSE "status"::text END)::"public"."post_status_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."post_status_enum_old"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."post_status_enum" RENAME TO "post_status_enum_new"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."post_status_enum" AS ENUM('pending', 'draft', 'processing', 'generated', 'scored', 'pending_review', 'review', 'approved', 'rejected', 'published', 'failed')`,
    );
    await queryRunner.query(
      `ALTER TABLE "posts" ALTER COLUMN "status" TYPE "public"."post_status_enum" USING (CASE "status"::text WHEN 'fb_failed' THEN 'failed' WHEN 'fb_rejected' THEN 'rejected' ELSE "status"::text END)::"public"."post_status_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."post_status_enum_new"`);
  }
}

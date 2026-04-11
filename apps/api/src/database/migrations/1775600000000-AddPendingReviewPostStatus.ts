import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPendingReviewPostStatus1775600000000
  implements MigrationInterface
{
  name = 'AddPendingReviewPostStatus1775600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."post_status_enum" RENAME TO "post_status_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."post_status_enum" AS ENUM('pending', 'draft', 'processing', 'generated', 'scored', 'pending_review', 'review', 'approved', 'rejected', 'published', 'failed')`,
    );
    await queryRunner.query(
      `ALTER TABLE "posts" ALTER COLUMN "status" TYPE "public"."post_status_enum" USING "status"::text::"public"."post_status_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."post_status_enum_old"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "posts" SET "status" = 'review' WHERE "status" = 'pending_review'`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."post_status_enum" RENAME TO "post_status_enum_new"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."post_status_enum" AS ENUM('pending', 'draft', 'processing', 'generated', 'scored', 'review', 'approved', 'rejected', 'published', 'failed')`,
    );
    await queryRunner.query(
      `ALTER TABLE "posts" ALTER COLUMN "status" TYPE "public"."post_status_enum" USING "status"::text::"public"."post_status_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."post_status_enum_new"`);
  }
}

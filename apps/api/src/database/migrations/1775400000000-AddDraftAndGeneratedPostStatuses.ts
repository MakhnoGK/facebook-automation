import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDraftAndGeneratedPostStatuses1775400000000
  implements MigrationInterface
{
  name = 'AddDraftAndGeneratedPostStatuses1775400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."post_status_enum" RENAME TO "post_status_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."post_status_enum" AS ENUM('pending', 'draft', 'processing', 'generated', 'review', 'approved', 'rejected', 'published', 'failed')`,
    );
    await queryRunner.query(
      `ALTER TABLE "posts" ALTER COLUMN "status" TYPE "public"."post_status_enum" USING "status"::text::"public"."post_status_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."post_status_enum_old"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "posts" SET "status" = 'pending' WHERE "status" IN ('draft', 'generated')`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."post_status_enum" RENAME TO "post_status_enum_new"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."post_status_enum" AS ENUM('pending', 'processing', 'review', 'approved', 'rejected', 'published', 'failed')`,
    );
    await queryRunner.query(
      `ALTER TABLE "posts" ALTER COLUMN "status" TYPE "public"."post_status_enum" USING "status"::text::"public"."post_status_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."post_status_enum_new"`);
  }
}

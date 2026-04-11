import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddManualPostSource1776300000000 implements MigrationInterface {
  name = 'AddManualPostSource1776300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."post_source_name_enum" ADD VALUE IF NOT EXISTS 'manual'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "posts" WHERE "source_name" = 'manual'`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."post_source_name_enum" RENAME TO "post_source_name_enum_with_manual"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."post_source_name_enum" AS ENUM('arxiv', 'devto', 'nasa_apod', 'reddit')`,
    );
    await queryRunner.query(
      `ALTER TABLE "posts" ALTER COLUMN "source_name" TYPE "public"."post_source_name_enum" USING "source_name"::text::"public"."post_source_name_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE "public"."post_source_name_enum_with_manual"`,
    );
  }
}

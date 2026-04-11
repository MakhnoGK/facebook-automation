import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ReplaceHackerNewsWithDevtoAndNasaApod1776000000000
  implements MigrationInterface
{
  name = 'ReplaceHackerNewsWithDevtoAndNasaApod1776000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "posts" WHERE "source_name" = 'hackernews'`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."post_source_name_enum" RENAME TO "post_source_name_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."post_source_name_enum" AS ENUM('arxiv', 'devto', 'nasa_apod', 'reddit')`,
    );
    await queryRunner.query(
      `ALTER TABLE "posts" ALTER COLUMN "source_name" TYPE "public"."post_source_name_enum" USING "source_name"::text::"public"."post_source_name_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."post_source_name_enum_old"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "posts" WHERE "source_name" IN ('devto', 'nasa_apod')`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."post_source_name_enum" RENAME TO "post_source_name_enum_new"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."post_source_name_enum" AS ENUM('arxiv', 'hackernews', 'reddit')`,
    );
    await queryRunner.query(
      `ALTER TABLE "posts" ALTER COLUMN "source_name" TYPE "public"."post_source_name_enum" USING "source_name"::text::"public"."post_source_name_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."post_source_name_enum_new"`);
  }
}

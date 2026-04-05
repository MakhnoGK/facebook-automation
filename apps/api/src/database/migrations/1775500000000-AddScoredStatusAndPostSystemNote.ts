import type {MigrationInterface, QueryRunner} from 'typeorm';

export class AddScoredStatusAndPostSystemNote1775500000000
    implements MigrationInterface {
    name = 'AddScoredStatusAndPostSystemNote1775500000000';

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `ALTER TYPE "public"."post_status_enum" RENAME TO "post_status_enum_old"`,
        );
        await queryRunner.query(
            `CREATE TYPE "public"."post_status_enum" AS ENUM('pending', 'draft', 'processing', 'generated', 'scored', 'review', 'approved', 'rejected', 'published', 'failed')`,
        );
        await queryRunner.query(
            `ALTER TABLE "posts" ALTER COLUMN "status" TYPE "public"."post_status_enum" USING "status"::text::"public"."post_status_enum"`,
        );
        await queryRunner.query(`DROP TYPE "public"."post_status_enum_old"`);
        await queryRunner.query(
            `ALTER TABLE "posts"
                ADD "system_note" text`,
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "posts" DROP COLUMN "system_note"`);
        await queryRunner.query(
            `UPDATE "posts"
             SET "status" = 'generated'
             WHERE "status" = 'scored'`,
        );
        await queryRunner.query(
            `ALTER TYPE "public"."post_status_enum" RENAME TO "post_status_enum_new"`,
        );
        await queryRunner.query(
            `CREATE TYPE "public"."post_status_enum" AS ENUM('pending', 'draft', 'processing', 'generated', 'review', 'approved', 'rejected', 'published', 'failed')`,
        );
        await queryRunner.query(
            `ALTER TABLE "posts" ALTER COLUMN "status" TYPE "public"."post_status_enum" USING "status"::text::"public"."post_status_enum"`,
        );
        await queryRunner.query(`DROP TYPE "public"."post_status_enum_new"`);
    }
}

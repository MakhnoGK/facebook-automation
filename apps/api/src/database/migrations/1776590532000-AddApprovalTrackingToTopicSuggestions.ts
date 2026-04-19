import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddApprovalTrackingToTopicSuggestions1776590532000
  implements MigrationInterface
{
  name = 'AddApprovalTrackingToTopicSuggestions1776590532000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "topic_suggestions" ADD COLUMN "approved_at" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(
      `ALTER TABLE "topic_suggestions" ADD COLUMN "approved_by" character varying(100)`,
    );
    await queryRunner.query(
      `ALTER TABLE "topic_suggestions" ADD COLUMN "rejected_at" TIMESTAMP WITH TIME ZONE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "topic_suggestions" DROP COLUMN "rejected_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "topic_suggestions" DROP COLUMN "approved_by"`,
    );
    await queryRunner.query(
      `ALTER TABLE "topic_suggestions" DROP COLUMN "approved_at"`,
    );
  }
}

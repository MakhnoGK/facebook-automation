import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddGenerationTrackingToTopicSuggestions1776700000000
  implements MigrationInterface
{
  name = 'AddGenerationTrackingToTopicSuggestions1776700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "topic_suggestions" ADD COLUMN "last_generation_error" text`,
    );
    await queryRunner.query(
      `ALTER TABLE "topic_suggestions" ADD COLUMN "generation_attempt_count" integer NOT NULL DEFAULT 0`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "topic_suggestions" DROP COLUMN "generation_attempt_count"`,
    );
    await queryRunner.query(
      `ALTER TABLE "topic_suggestions" DROP COLUMN "last_generation_error"`,
    );
  }
}

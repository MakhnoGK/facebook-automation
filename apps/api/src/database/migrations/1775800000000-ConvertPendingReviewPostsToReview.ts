import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ConvertPendingReviewPostsToReview1775800000000
  implements MigrationInterface
{
  name = 'ConvertPendingReviewPostsToReview1775800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "posts" SET "status" = 'review' WHERE "status" = 'pending_review'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "posts" SET "status" = 'pending_review' WHERE "status" = 'review' AND "scorer_score" IS NOT NULL`,
    );
  }
}

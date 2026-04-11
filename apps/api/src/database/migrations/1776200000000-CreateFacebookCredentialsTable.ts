import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateFacebookCredentialsTable1776200000000
  implements MigrationInterface
{
  name = 'CreateFacebookCredentialsTable1776200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "facebook_credentials" ("id" SERIAL NOT NULL, "app_id" character varying NOT NULL, "app_secret" character varying NOT NULL, "user_access_token" text NOT NULL, "page_access_token" text NOT NULL, "token_expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "last_refreshed_at" TIMESTAMP WITH TIME ZONE NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_facebook_credentials_id" PRIMARY KEY ("id"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "facebook_credentials"`);
  }
}

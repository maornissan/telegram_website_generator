import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddImageSource1782276533200 implements MigrationInterface {
  name = 'AddImageSource1782276533200';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."project_settings_imagesource_enum" AS ENUM('stock', 'ai')`,
    );
    await queryRunner.query(
      `ALTER TABLE "project_settings" ADD "imageSource" "public"."project_settings_imagesource_enum" NOT NULL DEFAULT 'stock'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "project_settings" DROP COLUMN "imageSource"`,
    );
    await queryRunner.query(
      `DROP TYPE "public"."project_settings_imagesource_enum"`,
    );
  }
}

import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Adds an optional brand/company name to project settings. When null, the
 * pipeline derives a brand name from the subject (existing behavior).
 */
export class AddBrandName1782276533300 implements MigrationInterface {
  name = 'AddBrandName1782276533300';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "project_settings" ADD "brandName" character varying(80)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "project_settings" DROP COLUMN "brandName"`,
    );
  }
}

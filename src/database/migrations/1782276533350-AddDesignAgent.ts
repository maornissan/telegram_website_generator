import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Registers the Design agent (Agent J) on the generation-step agent enum.
 * Inserted after 'structure' to mirror the AgentKey declaration order.
 *
 * Postgres cannot DROP a value from an enum, so the down migration rebuilds
 * the type without 'design' (which must be unused by then).
 */
export class AddDesignAgent1782276533350 implements MigrationInterface {
  name = 'AddDesignAgent1782276533350';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."generation_steps_agent_enum" ADD VALUE IF NOT EXISTS 'design' AFTER 'structure'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."generation_steps_agent_enum" RENAME TO "generation_steps_agent_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."generation_steps_agent_enum" AS ENUM('orchestrator', 'content', 'structure', 'keywords', 'logo', 'images', 'code', 'assembly', 'qa', 'seo')`,
    );
    await queryRunner.query(
      `DELETE FROM "generation_steps" WHERE "agent" = 'design'`,
    );
    await queryRunner.query(
      `ALTER TABLE "generation_steps" ALTER COLUMN "agent" TYPE "public"."generation_steps_agent_enum" USING "agent"::text::"public"."generation_steps_agent_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE "public"."generation_steps_agent_enum_old"`,
    );
  }
}

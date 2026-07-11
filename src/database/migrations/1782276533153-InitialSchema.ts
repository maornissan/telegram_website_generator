import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1782276533153 implements MigrationInterface {
  name = 'InitialSchema1782276533153';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
    await queryRunner.query(
      `CREATE TYPE "public"."generation_steps_agent_enum" AS ENUM('orchestrator', 'content', 'structure', 'logo', 'images', 'code', 'assembly', 'qa', 'seo')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."generation_steps_status_enum" AS ENUM('pending', 'running', 'completed', 'warning', 'failed', 'skipped')`,
    );
    await queryRunner.query(
      `CREATE TABLE "generation_steps" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "agent" "public"."generation_steps_agent_enum" NOT NULL, "order" integer NOT NULL DEFAULT '0', "status" "public"."generation_steps_status_enum" NOT NULL DEFAULT 'pending', "message" character varying(300), "metadata" jsonb, "startedAt" TIMESTAMP WITH TIME ZONE, "finishedAt" TIMESTAMP WITH TIME ZONE, "jobId" uuid, CONSTRAINT "PK_7789b50812082d78a5e3a1cf1c0" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."project_settings_websitetype_enum" AS ENUM('company', 'freelancer', 'portfolio', 'ecommerce', 'blog', 'landing', 'restaurant', 'nonprofit', 'event', 'personal')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."project_settings_outputtype_enum" AS ENUM('static', 'nextjs')`,
    );
    await queryRunner.query(
      `CREATE TABLE "project_settings" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "subject" character varying(200), "brief" text, "pageCount" integer NOT NULL DEFAULT '3', "country" character varying(80), "languageCode" character varying(8) NOT NULL DEFAULT 'en', "languageName" character varying(40) NOT NULL DEFAULT 'English', "direction" character varying(3) NOT NULL DEFAULT 'ltr', "imageCount" integer NOT NULL DEFAULT '6', "websiteType" "public"."project_settings_websitetype_enum", "outputType" "public"."project_settings_outputtype_enum" NOT NULL DEFAULT 'static', "primaryColor" character varying(9) NOT NULL DEFAULT '#2563eb', "accentColor" character varying(9) NOT NULL DEFAULT '#7c3aed', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_744b5c99a54e4ad449a194f8077" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "website_projects" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "ownerChatId" character varying(64) NOT NULL, "ownerUserId" character varying(64), "slug" character varying(80), "active" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "settingsId" uuid, CONSTRAINT "REL_918919d5843c379830f0600759" UNIQUE ("settingsId"), CONSTRAINT "PK_7fd42ebb9a0b3fcded510bac80d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0f5882bd63994611e825e8a3ac" ON "website_projects" ("ownerChatId") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."generation_jobs_status_enum" AS ENUM('queued', 'running', 'succeeded', 'failed')`,
    );
    await queryRunner.query(
      `CREATE TABLE "generation_jobs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "status" "public"."generation_jobs_status_enum" NOT NULL DEFAULT 'queued', "outputDir" character varying(500), "startedAt" TIMESTAMP WITH TIME ZONE, "finishedAt" TIMESTAMP WITH TIME ZONE, "durationMs" integer, "pageCount" integer NOT NULL DEFAULT '0', "imageCount" integer NOT NULL DEFAULT '0', "logoGenerated" boolean NOT NULL DEFAULT false, "error" text, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "projectId" uuid, CONSTRAINT "PK_6b6b705e0fed45c8440c1d7d637" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b9a61c98f517ec44cb492056cc" ON "generation_jobs" ("projectId") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."generated_assets_type_enum" AS ENUM('page', 'image', 'logo', 'style', 'script', 'config', 'legal', 'meta')`,
    );
    await queryRunner.query(
      `CREATE TABLE "generated_assets" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "type" "public"."generated_assets_type_enum" NOT NULL, "path" character varying(500) NOT NULL, "bytes" integer NOT NULL DEFAULT '0', "meta" jsonb, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "jobId" uuid, CONSTRAINT "PK_e19f00b86aa878e8885a13fc663" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "generation_steps" ADD CONSTRAINT "FK_8f2837500995f5970dd81346c74" FOREIGN KEY ("jobId") REFERENCES "generation_jobs"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "website_projects" ADD CONSTRAINT "FK_918919d5843c379830f0600759f" FOREIGN KEY ("settingsId") REFERENCES "project_settings"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "generation_jobs" ADD CONSTRAINT "FK_b9a61c98f517ec44cb492056cc4" FOREIGN KEY ("projectId") REFERENCES "website_projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "generated_assets" ADD CONSTRAINT "FK_2c49e11af9258b83ea423d3c2de" FOREIGN KEY ("jobId") REFERENCES "generation_jobs"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "generated_assets" DROP CONSTRAINT "FK_2c49e11af9258b83ea423d3c2de"`,
    );
    await queryRunner.query(
      `ALTER TABLE "generation_jobs" DROP CONSTRAINT "FK_b9a61c98f517ec44cb492056cc4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "website_projects" DROP CONSTRAINT "FK_918919d5843c379830f0600759f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "generation_steps" DROP CONSTRAINT "FK_8f2837500995f5970dd81346c74"`,
    );
    await queryRunner.query(`DROP TABLE "generated_assets"`);
    await queryRunner.query(`DROP TYPE "public"."generated_assets_type_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_b9a61c98f517ec44cb492056cc"`,
    );
    await queryRunner.query(`DROP TABLE "generation_jobs"`);
    await queryRunner.query(`DROP TYPE "public"."generation_jobs_status_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_0f5882bd63994611e825e8a3ac"`,
    );
    await queryRunner.query(`DROP TABLE "website_projects"`);
    await queryRunner.query(`DROP TABLE "project_settings"`);
    await queryRunner.query(
      `DROP TYPE "public"."project_settings_outputtype_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE "public"."project_settings_websitetype_enum"`,
    );
    await queryRunner.query(`DROP TABLE "generation_steps"`);
    await queryRunner.query(
      `DROP TYPE "public"."generation_steps_status_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."generation_steps_agent_enum"`);
  }
}

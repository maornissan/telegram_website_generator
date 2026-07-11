import 'reflect-metadata';
import { DataSource } from 'typeorm';
import configuration from '../config/configuration';
import { GeneratedAsset } from '../projects/entities/generated-asset.entity';
import { GenerationJob } from '../projects/entities/generation-job.entity';
import { GenerationStep } from '../projects/entities/generation-step.entity';
import { ProjectSettings } from '../projects/entities/project-settings.entity';
import { WebsiteProject } from '../projects/entities/website-project.entity';

/**
 * Standalone DataSource for the TypeORM CLI (migration generate/run/revert).
 * The Nest app uses TypeOrmModule.forRootAsync instead, but this mirrors the
 * same connection config so generated migrations match the entities.
 */
const db = configuration().database;

export default new DataSource({
  type: 'postgres',
  ...(db.url
    ? { url: db.url }
    : {
        host: db.host,
        port: db.port,
        username: db.username,
        password: db.password,
        database: db.database,
      }),
  entities: [
    ProjectSettings,
    WebsiteProject,
    GenerationJob,
    GenerationStep,
    GeneratedAsset,
  ],
  migrations: ['src/database/migrations/*.ts'],
  synchronize: false,
  logging: db.logging,
});

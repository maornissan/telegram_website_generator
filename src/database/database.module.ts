import { join } from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { AppConfig } from '../config/configuration';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>) => {
        const db = config.get('database', { infer: true });
        const common = {
          autoLoadEntities: true,
          synchronize: db.synchronize,
          logging: db.logging,
          // Compiled migration files (this module lives in dist/database at
          // runtime). When synchronize is off (production), these create and
          // evolve the schema; migrationsRun applies any pending ones on boot.
          migrations: [join(__dirname, 'migrations', '*.js')] as string[],
          migrationsRun: !db.synchronize,
        };

        if (db.url) {
          return { type: 'postgres' as const, url: db.url, ...common };
        }
        return {
          type: 'postgres' as const,
          host: db.host,
          port: db.port,
          username: db.username,
          password: db.password,
          database: db.database,
          ...common,
        };
      },
    }),
  ],
})
export class DatabaseModule {}

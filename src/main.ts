import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import type { AppConfig } from './config/configuration';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.enableShutdownHooks(); // so the bot stops cleanly on SIGINT/SIGTERM

  const config = app.get<ConfigService<AppConfig, true>>(ConfigService);
  const port = config.get('port', { infer: true });
  await app.listen(port);

  const logger = new Logger('Bootstrap');
  logger.log(`HTTP health endpoint on http://localhost:${port}/health`);
  logger.log(
    `Providers — LLM: ${config.get('llm', { infer: true }).provider}, ` +
      `images: ${config.get('images', { infer: true }).provider}, ` +
      `logo: ${config.get('imagegen', { infer: true }).provider}`,
  );
}

void bootstrap();

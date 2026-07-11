import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AgentsModule } from './agents/agents.module';
import configuration from './config/configuration';
import { envValidationSchema } from './config/env.validation';
import { DatabaseModule } from './database/database.module';
import { GenerationModule } from './generation/generation.module';
import { ImageGenModule } from './imagegen/imagegen.module';
import { ImagesModule } from './images/images.module';
import { LlmModule } from './llm/llm.module';
import { ProjectsModule } from './projects/projects.module';
import { TelegramModule } from './telegram/telegram.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validationSchema: envValidationSchema,
      validationOptions: { allowUnknown: true, abortEarly: false },
    }),
    DatabaseModule,
    LlmModule,
    ImagesModule,
    ImageGenModule,
    ProjectsModule,
    AgentsModule,
    GenerationModule,
    TelegramModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

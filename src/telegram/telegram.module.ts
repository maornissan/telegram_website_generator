import { Module } from '@nestjs/common';
import { GenerationModule } from '../generation/generation.module';
import { ProjectsModule } from '../projects/projects.module';
import { SessionStore } from './telegram.session';
import { TelegramService } from './telegram.service';

@Module({
  imports: [ProjectsModule, GenerationModule],
  providers: [TelegramService, SessionStore],
})
export class TelegramModule {}

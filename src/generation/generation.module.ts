import { Module } from '@nestjs/common';
import { AgentsModule } from '../agents/agents.module';
import { ProjectsModule } from '../projects/projects.module';
import { GenerationService } from './generation.service';

@Module({
  imports: [ProjectsModule, AgentsModule],
  providers: [GenerationService],
  exports: [GenerationService],
})
export class GenerationModule {}

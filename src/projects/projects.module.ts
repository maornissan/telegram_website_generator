import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GeneratedAsset } from './entities/generated-asset.entity';
import { GenerationJob } from './entities/generation-job.entity';
import { GenerationStep } from './entities/generation-step.entity';
import { ProjectSettings } from './entities/project-settings.entity';
import { WebsiteProject } from './entities/website-project.entity';
import { JobsService } from './jobs.service';
import { ProjectsService } from './projects.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      WebsiteProject,
      ProjectSettings,
      GenerationJob,
      GenerationStep,
      GeneratedAsset,
    ]),
  ],
  providers: [ProjectsService, JobsService],
  exports: [ProjectsService, JobsService, TypeOrmModule],
})
export class ProjectsModule {}

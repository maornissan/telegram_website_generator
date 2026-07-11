import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { join } from 'node:path';
import { Repository } from 'typeorm';
import type { AppConfig } from '../config/configuration';
import { GenerationStatus } from '../common/enums/generation.enums';
import { slugify } from '../common/utils/slugify';
import { OrchestratorService } from '../agents/orchestrator.service';
import type { ProgressListener } from '../agents/progress.types';
import { GeneratedAsset } from '../projects/entities/generated-asset.entity';
import { GenerationStep } from '../projects/entities/generation-step.entity';
import { GenerationJob } from '../projects/entities/generation-job.entity';
import { WebsiteProject } from '../projects/entities/website-project.entity';
import { JobsService } from '../projects/jobs.service';
import { ProjectsService } from '../projects/projects.service';
import type { GenerationSummary } from './generation.types';

/**
 * Bridges a configured project to the agent pipeline: creates the job, runs the
 * orchestrator (streaming progress), persists steps/assets, and returns a
 * human-facing summary.
 */
@Injectable()
export class GenerationService {
  private readonly logger = new Logger(GenerationService.name);

  constructor(
    private readonly projects: ProjectsService,
    private readonly jobs: JobsService,
    private readonly orchestrator: OrchestratorService,
    private readonly config: ConfigService<AppConfig, true>,
    @InjectRepository(GenerationStep)
    private readonly steps: Repository<GenerationStep>,
    @InjectRepository(GeneratedAsset)
    private readonly assets: Repository<GeneratedAsset>,
  ) {}

  async generate(
    project: WebsiteProject,
    onSnapshot: ProgressListener,
  ): Promise<GenerationSummary> {
    const validation = this.projects.validate(project);
    if (!validation.ready) {
      throw new BadRequestException(
        `Settings incomplete: missing ${validation.missing.join(', ')}`,
      );
    }

    const settings = this.projects.toWebsiteSettings(project);
    const job = await this.jobs.createQueued(project);

    const outputRoot = this.config.get('outputRoot', { infer: true });
    const slug = project.slug ?? slugify(settings.subject);
    const outputDir = join(outputRoot, `${slug}-${job.id.slice(0, 8)}`);

    job.status = GenerationStatus.RUNNING;
    job.startedAt = new Date();
    job.outputDir = outputDir;
    await this.jobs.save(job);

    const result = await this.orchestrator.run(
      { jobId: job.id, settings, outputDir },
      onSnapshot,
    );

    await this.persistSteps(job, result.steps);
    await this.persistAssets(job, result.context.files);

    const ctx = result.context;
    const contentPages =
      ctx.content?.pages.filter((p) => !p.isLegal).length ?? 0;
    const totalPages = ctx.content?.pages.length ?? 0;
    const images = ctx.images?.all.length ?? 0;

    job.status = result.status;
    job.finishedAt = new Date();
    job.durationMs = result.durationMs;
    job.pageCount = contentPages;
    job.imageCount = images;
    job.logoGenerated = ctx.logo?.generated ?? false;
    job.error = result.error ?? null;
    await this.jobs.save(job);

    this.logger.log(
      `Job ${job.id} ${result.status} in ${result.durationMs}ms → ${outputDir}`,
    );

    return {
      jobId: job.id,
      status: result.status,
      outputDir,
      brandName: ctx.brandName,
      siteName: ctx.content?.siteName ?? ctx.brandName,
      outputType: settings.outputType,
      language: settings.languageName,
      contentPages,
      totalPages,
      images,
      imageSource: settings.imageSource,
      logoGenerated: ctx.logo?.generated ?? false,
      totalFiles: ctx.files.length,
      durationMs: result.durationMs,
      warnings: ctx.warnings,
      error: result.error,
      usedRealProviders: ctx.usedRealProviders,
    };
  }

  private async persistSteps(
    job: GenerationJob,
    steps: import('../agents/progress.types').StepView[],
  ): Promise<void> {
    const entities = steps.map((sv, index) =>
      this.steps.create({
        job,
        agent: sv.key,
        order: index,
        status: sv.status,
        message: sv.message ?? null,
        metadata: sv.metadata ?? null,
        startedAt: sv.startedAt ? new Date(sv.startedAt) : null,
        finishedAt: sv.finishedAt ? new Date(sv.finishedAt) : null,
      }),
    );
    await this.steps.save(entities);
  }

  private async persistAssets(
    job: GenerationJob,
    files: import('../agents/agent.types').GeneratedFile[],
  ): Promise<void> {
    const entities = files.map((f) =>
      this.assets.create({
        job,
        type: f.assetType,
        path: f.path,
        bytes: f.bytes ? f.bytes.length : Buffer.byteLength(f.text ?? ''),
        meta: f.meta ?? null,
      }),
    );
    await this.assets.save(entities);
  }
}

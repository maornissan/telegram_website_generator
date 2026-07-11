import { Injectable, Logger } from '@nestjs/common';
import { GenerationStatus, StepStatus } from '../common/enums/generation.enums';
import type { WebsiteSettings } from '../common/interfaces/website-settings.interface';
import { withRetry } from '../common/utils/retry';
import type { Agent, GenerationContext, StepReporter } from './agent.types';
import { deriveBrandName } from './brand.util';
import { AssemblyAgent } from './assembly/assembly.agent';
import { CodeAgent } from './code/code.agent';
import { ContentAgent } from './content/content.agent';
import { DesignAgent } from './design/design.agent';
import { ImagesAgent } from './images/images.agent';
import { KeywordsAgent } from './keywords/keywords.agent';
import { LogoAgent } from './logo/logo.agent';
import type { ProgressListener, StepView } from './progress.types';
import { ProgressTracker } from './progress-tracker';
import { QaAgent } from './qa/qa.agent';
import { SeoAgent } from './seo/seo.agent';
import { StructureAgent } from './structure/structure.agent';

export interface OrchestrationParams {
  jobId: string;
  settings: WebsiteSettings;
  outputDir: string;
}

export interface OrchestrationResult {
  context: GenerationContext;
  steps: StepView[];
  durationMs: number;
  status: GenerationStatus;
  error?: string;
}

/**
 * The conductor. Runs the agents in dependency-ordered phases over a single
 * shared GenerationContext, emitting a progress snapshot after every change.
 * Independent agents within a phase run in parallel.
 */
@Injectable()
export class OrchestratorService {
  private readonly logger = new Logger(OrchestratorService.name);

  constructor(
    private readonly structure: StructureAgent,
    private readonly content: ContentAgent,
    private readonly design: DesignAgent,
    private readonly logo: LogoAgent,
    private readonly keywords: KeywordsAgent,
    private readonly images: ImagesAgent,
    private readonly code: CodeAgent,
    private readonly seo: SeoAgent,
    private readonly assembly: AssemblyAgent,
    private readonly qa: QaAgent,
  ) {}

  async run(
    params: OrchestrationParams,
    onSnapshot: ProgressListener,
  ): Promise<OrchestrationResult> {
    const ctx: GenerationContext = {
      jobId: params.jobId,
      settings: params.settings,
      brandName:
        params.settings.brandName.trim() ||
        deriveBrandName(params.settings.subject),
      outputDir: params.outputDir,
      files: [],
      warnings: [],
      usedRealProviders: false,
    };

    // Execution order (letters refer to the original spec).
    const phases: Agent[][] = [
      [this.structure], // C
      [this.content, this.design, this.logo, this.keywords], // A + J + F + K in parallel
      [this.images], // B
      [this.code], // D
      [this.seo], // H
      [this.assembly], // E
      [this.qa], // G
    ];
    const order = phases.flat().map((a) => a.key);
    const tracker = new ProgressTracker(params.jobId, order);

    const emit = (status: GenerationStatus) => {
      try {
        onSnapshot(tracker.snapshot(status));
      } catch (err) {
        this.logger.warn(`progress listener threw: ${(err as Error).message}`);
      }
    };

    emit(GenerationStatus.RUNNING);

    try {
      for (const phase of phases) {
        await Promise.all(
          phase.map((agent) => this.execAgent(agent, ctx, tracker, emit)),
        );
      }
      emit(GenerationStatus.SUCCEEDED);
      return {
        context: ctx,
        steps: tracker.list(),
        durationMs: tracker.elapsedMs,
        status: GenerationStatus.SUCCEEDED,
      };
    } catch (err) {
      emit(GenerationStatus.FAILED);
      return {
        context: ctx,
        steps: tracker.list(),
        durationMs: tracker.elapsedMs,
        status: GenerationStatus.FAILED,
        error: (err as Error).message,
      };
    }
  }

  private async execAgent(
    agent: Agent,
    ctx: GenerationContext,
    tracker: ProgressTracker,
    emit: (status: GenerationStatus) => void,
  ): Promise<void> {
    let hadWarning = false;
    const reporter: StepReporter = {
      progress: (message, metadata) => {
        tracker.update(agent.key, message, metadata);
        emit(GenerationStatus.RUNNING);
      },
      warn: (message) => {
        hadWarning = true;
        ctx.warnings.push(`[${agent.title}] ${message}`);
        tracker.update(agent.key, message);
        emit(GenerationStatus.RUNNING);
      },
    };

    tracker.start(agent.key);
    emit(GenerationStatus.RUNNING);

    try {
      await withRetry(() => agent.run(ctx, reporter), {
        retries: 1,
        onRetry: (e, attempt) =>
          this.logger.warn(
            `${agent.title} retry #${attempt}: ${(e as Error).message}`,
          ),
      });
      tracker.finish(
        agent.key,
        hadWarning ? StepStatus.WARNING : StepStatus.COMPLETED,
      );
      emit(GenerationStatus.RUNNING);
    } catch (err) {
      this.logger.error(`${agent.title} failed: ${(err as Error).message}`);
      tracker.finish(agent.key, StepStatus.FAILED, (err as Error).message);
      emit(GenerationStatus.RUNNING);
      throw err;
    }
  }
}

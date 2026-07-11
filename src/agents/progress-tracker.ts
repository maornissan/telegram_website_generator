import {
  AGENT_LABELS,
  AgentKey,
  GenerationStatus,
  StepStatus,
} from '../common/enums/generation.enums';
import type { GenerationProgress, StepView } from './progress.types';

/** Holds the live state of each pipeline step and builds immutable snapshots. */
export class ProgressTracker {
  private readonly steps = new Map<AgentKey, StepView>();
  private readonly startedAt = Date.now();

  constructor(
    private readonly jobId: string,
    order: AgentKey[],
  ) {
    for (const key of order) {
      this.steps.set(key, {
        key,
        title: AGENT_LABELS[key],
        status: StepStatus.PENDING,
      });
    }
  }

  start(key: AgentKey): void {
    const s = this.steps.get(key);
    if (s) {
      s.status = StepStatus.RUNNING;
      s.startedAt = Date.now();
    }
  }

  update(
    key: AgentKey,
    message: string,
    metadata?: Record<string, unknown>,
  ): void {
    const s = this.steps.get(key);
    if (s) {
      s.message = message;
      if (metadata) s.metadata = { ...s.metadata, ...metadata };
    }
  }

  finish(key: AgentKey, status: StepStatus, message?: string): void {
    const s = this.steps.get(key);
    if (s) {
      s.status = status;
      s.finishedAt = Date.now();
      if (message) s.message = message;
    }
  }

  list(): StepView[] {
    return [...this.steps.values()].map((s) => ({ ...s }));
  }

  snapshot(status: GenerationStatus): GenerationProgress {
    return {
      jobId: this.jobId,
      status,
      steps: this.list(),
      startedAt: this.startedAt,
    };
  }

  get elapsedMs(): number {
    return Date.now() - this.startedAt;
  }
}

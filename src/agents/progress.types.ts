import type {
  AgentKey,
  GenerationStatus,
  StepStatus,
} from '../common/enums/generation.enums';

export interface StepView {
  key: AgentKey;
  title: string;
  status: StepStatus;
  message?: string;
  startedAt?: number;
  finishedAt?: number;
  metadata?: Record<string, unknown>;
}

export interface GenerationProgress {
  jobId: string;
  status: GenerationStatus;
  steps: StepView[];
  startedAt: number;
}

export type ProgressListener = (snapshot: GenerationProgress) => void;

export enum GenerationStatus {
  QUEUED = 'queued',
  RUNNING = 'running',
  SUCCEEDED = 'succeeded',
  FAILED = 'failed',
}

export enum StepStatus {
  PENDING = 'pending',
  RUNNING = 'running',
  COMPLETED = 'completed',
  WARNING = 'warning',
  FAILED = 'failed',
  SKIPPED = 'skipped',
}

/** Stable keys for each agent in the pipeline. */
export enum AgentKey {
  ORCHESTRATOR = 'orchestrator',
  CONTENT = 'content', // Agent A
  STRUCTURE = 'structure', // Agent C
  DESIGN = 'design', // Agent J — visual identity
  LOGO = 'logo', // Agent F
  KEYWORDS = 'keywords', // Agent K
  IMAGES = 'images', // Agent B
  CODE = 'code', // Agent D
  ASSEMBLY = 'assembly', // Agent E
  QA = 'qa', // Agent G
  SEO = 'seo', // Agent H
}

/** Human-facing label + letter shown in the Telegram progress checklist. */
export const AGENT_LABELS: Record<AgentKey, string> = {
  [AgentKey.ORCHESTRATOR]: 'Orchestrator',
  [AgentKey.CONTENT]: 'A · Content',
  [AgentKey.STRUCTURE]: 'C · Structure',
  [AgentKey.DESIGN]: 'J · Design',
  [AgentKey.LOGO]: 'F · Logo',
  [AgentKey.KEYWORDS]: 'K · Keywords',
  [AgentKey.IMAGES]: 'B · Images',
  [AgentKey.CODE]: 'D · Code',
  [AgentKey.ASSEMBLY]: 'E · Assembly',
  [AgentKey.QA]: 'G · QA',
  [AgentKey.SEO]: 'H · SEO',
};

export enum AssetType {
  PAGE = 'page',
  IMAGE = 'image',
  LOGO = 'logo',
  STYLE = 'style',
  SCRIPT = 'script',
  CONFIG = 'config',
  LEGAL = 'legal',
  META = 'meta',
}

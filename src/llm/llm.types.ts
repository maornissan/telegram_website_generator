export type LlmRole = 'system' | 'user' | 'assistant';

export interface LlmMessage {
  role: LlmRole;
  content: string;
}

export interface LlmCompletionOptions {
  system?: string;
  maxTokens?: number;
  temperature?: number;
  /** Ask the provider for strict JSON output (native JSON/structured-output
   *  mode) when it supports one. Providers that don't fall back gracefully and
   *  the caller's JSON-repair pass still applies. */
  json?: boolean;
}

export interface LlmProvider {
  readonly name: string;
  /** True when the provider talks to a real API (vs the offline mock). */
  readonly isReal: boolean;
  complete(
    messages: LlmMessage[],
    options?: LlmCompletionOptions,
  ): Promise<string>;
}

/** A structured request. The agent always supplies a deterministic `fallback`
 *  so the pipeline produces a coherent result even offline or on bad JSON. */
export interface JsonRequest<T> {
  system?: string;
  prompt: string;
  /** Optional shape hint appended to the prompt to steer the model. */
  schemaHint?: string;
  fallback: () => T | Promise<T>;
  maxTokens?: number;
  temperature?: number;
}

export interface JsonResult<T> {
  data: T;
  source: 'llm' | 'fallback';
}

export const LLM_PROVIDER = Symbol('LLM_PROVIDER');

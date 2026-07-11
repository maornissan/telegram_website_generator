import { Inject, Injectable, Logger } from '@nestjs/common';
import { withRetry } from '../common/utils/retry';
import { extractJson } from './json.util';
import {
  LLM_PROVIDER,
  type JsonRequest,
  type JsonResult,
  type LlmCompletionOptions,
  type LlmMessage,
  type LlmProvider,
} from './llm.types';

/**
 * Facade over the active LLM provider. `json()` is the workhorse for agents:
 * it asks the model for strict JSON, parses/repairs it, and transparently falls
 * back to the agent's deterministic builder when the provider is the mock, the
 * call fails, or the JSON can't be parsed.
 */
@Injectable()
export class LlmService {
  private readonly logger = new Logger(LlmService.name);

  constructor(@Inject(LLM_PROVIDER) private readonly provider: LlmProvider) {}

  get providerName(): string {
    return this.provider.name;
  }

  get isReal(): boolean {
    return this.provider.isReal;
  }

  async complete(
    messages: LlmMessage[],
    options?: LlmCompletionOptions,
  ): Promise<string> {
    return withRetry(() => this.provider.complete(messages, options), {
      retries: 2,
      onRetry: (err, attempt) =>
        this.logger.warn(`LLM retry #${attempt}: ${(err as Error).message}`),
    });
  }

  async json<T>(req: JsonRequest<T>): Promise<JsonResult<T>> {
    if (!this.provider.isReal) {
      return { data: await req.fallback(), source: 'fallback' };
    }

    const system =
      (req.system ? req.system + '\n\n' : '') +
      'You are a precise generator. Respond with a single valid JSON value and ' +
      'nothing else — no markdown, no commentary.';

    const prompt = req.schemaHint
      ? `${req.prompt}\n\nReturn JSON shaped like:\n${req.schemaHint}`
      : req.prompt;

    try {
      const raw = await this.complete([{ role: 'user', content: prompt }], {
        system,
        maxTokens: req.maxTokens,
        temperature: req.temperature,
        json: true,
      });
      return { data: extractJson<T>(raw), source: 'llm' };
    } catch (err) {
      this.logger.warn(
        `LLM json() failed (${(err as Error).message}); using fallback`,
      );
      return { data: await req.fallback(), source: 'fallback' };
    }
  }
}

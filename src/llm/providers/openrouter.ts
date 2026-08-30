import { Logger } from '@nestjs/common';
import type {
  LlmCompletionOptions,
  LlmMessage,
  LlmProvider,
} from '../llm.types';

interface OpenRouterConfig {
  apiKey: string;
  model: string;
  maxTokens: number;
  temperature: number;
}

/** OpenRouter Chat Completions provider (REST, no SDK dependency). */
export class OpenRouterLlmProvider implements LlmProvider {
  readonly name = 'openrouter';
  readonly isReal = true;
  private readonly logger = new Logger(OpenRouterLlmProvider.name);
  private readonly endpoint = 'https://openrouter.ai/api/v1/chat/completions';

  constructor(private readonly config: OpenRouterConfig) {}

  async complete(
    messages: LlmMessage[],
    options?: LlmCompletionOptions,
  ): Promise<string> {
    const payloadMessages = options?.system
      ? [{ role: 'system', content: options.system }, ...messages]
      : messages;

    const res = await fetch(this.endpoint, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        model: this.config.model,
        max_tokens: options?.maxTokens ?? this.config.maxTokens,
        temperature: options?.temperature ?? this.config.temperature,
        messages: payloadMessages,
        // Native JSON mode: the API guarantees syntactically valid JSON. It
        // requires the word "JSON" to appear in the prompt — every JSON caller
        // already includes it.
        ...(options?.json ? { response_format: { type: 'json_object' } } : {}),
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      this.logger.error(`OpenRouter API ${res.status}: ${body.slice(0, 300)}`);
      throw new Error(`OpenRouter API error ${res.status}`);
    }

    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return json.choices?.[0]?.message?.content ?? '';
  }
}

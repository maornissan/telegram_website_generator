import { Logger } from '@nestjs/common';
import type {
  LlmCompletionOptions,
  LlmMessage,
  LlmProvider,
} from '../llm.types';

interface OpenAiConfig {
  apiKey: string;
  model: string;
  maxTokens: number;
  temperature: number;
}

/** OpenAI Chat Completions provider (REST, no SDK dependency). */
export class OpenAiLlmProvider implements LlmProvider {
  readonly name = 'openai';
  readonly isReal = true;
  private readonly logger = new Logger(OpenAiLlmProvider.name);
  private readonly endpoint = 'https://api.openai.com/v1/chat/completions';

  constructor(private readonly config: OpenAiConfig) {}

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
      this.logger.error(`OpenAI API ${res.status}: ${body.slice(0, 300)}`);
      throw new Error(`OpenAI API error ${res.status}`);
    }

    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return json.choices?.[0]?.message?.content ?? '';
  }
}

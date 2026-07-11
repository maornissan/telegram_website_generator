import { Logger } from '@nestjs/common';
import type {
  LlmCompletionOptions,
  LlmMessage,
  LlmProvider,
} from '../llm.types';

interface AnthropicConfig {
  apiKey: string;
  model: string;
  maxTokens: number;
  temperature: number;
}

/** Anthropic Messages API provider (REST, no SDK dependency). */
export class AnthropicProvider implements LlmProvider {
  readonly name = 'anthropic';
  readonly isReal = true;
  private readonly logger = new Logger(AnthropicProvider.name);
  private readonly endpoint = 'https://api.anthropic.com/v1/messages';

  constructor(private readonly config: AnthropicConfig) {}

  async complete(
    messages: LlmMessage[],
    options?: LlmCompletionOptions,
  ): Promise<string> {
    // Note: `options.json` is honored only by the OpenAI-shaped providers
    // (response_format: json_object). The Messages API has no schema-less JSON
    // mode — its structured-outputs feature requires a full JSON schema — so
    // here we rely on the caller's prompt + the JSON5 repair pass in
    // extractJson(). The system prompt already requests strict JSON.
    const systemParts = messages
      .filter((m) => m.role === 'system')
      .map((m) => m.content);
    if (options?.system) systemParts.unshift(options.system);

    const chat = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({ role: m.role, content: m.content }));

    const res = await fetch(this.endpoint, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': this.config.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: this.config.model,
        max_tokens: options?.maxTokens ?? this.config.maxTokens,
        temperature: options?.temperature ?? this.config.temperature,
        system: systemParts.join('\n\n') || undefined,
        messages: chat,
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      this.logger.error(`Anthropic API ${res.status}: ${body.slice(0, 300)}`);
      throw new Error(`Anthropic API error ${res.status}`);
    }

    const json = (await res.json()) as {
      content?: Array<{ type: string; text?: string }>;
    };
    return (json.content ?? [])
      .filter((b) => b.type === 'text')
      .map((b) => b.text ?? '')
      .join('');
  }
}

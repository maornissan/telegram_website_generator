import { Logger } from '@nestjs/common';
import type {
  LlmCompletionOptions,
  LlmMessage,
  LlmProvider,
} from '../llm.types';

interface AzureOpenAiConfig {
  apiKey: string;
  /** Resource endpoint, e.g. https://my-resource.openai.azure.com */
  endpoint: string;
  /** Deployment name (the Azure equivalent of an OpenAI model id). */
  deployment: string;
  apiVersion: string;
  maxTokens: number;
  temperature: number;
}

/** Azure OpenAI Chat Completions provider (REST, no SDK dependency).
 *  Shares OpenAI's request/response shape and authenticates with the `api-key`
 *  header. Supports both the classic deployment-routed endpoint
 *  (`{resource}.openai.azure.com`) and the newer OpenAI-compatible v1 surface
 *  (`.../openai/v1`), where the deployment is passed as `model` in the body. */
export class AzureOpenAiLlmProvider implements LlmProvider {
  readonly name = 'azure';
  readonly isReal = true;
  private readonly logger = new Logger(AzureOpenAiLlmProvider.name);
  private readonly endpoint: string;
  /** True for the OpenAI-compatible `/openai/v1` surface. */
  private readonly v1: boolean;

  constructor(private readonly config: AzureOpenAiConfig) {
    const base = config.endpoint.replace(/\/+$/, '');
    this.v1 = /\/openai\/v\d+$/.test(base);
    this.endpoint = this.v1
      ? `${base}/chat/completions`
      : `${base}/openai/deployments/${config.deployment}` +
        `/chat/completions?api-version=${config.apiVersion}`;
  }

  async complete(
    messages: LlmMessage[],
    options?: LlmCompletionOptions,
  ): Promise<string> {
    const payloadMessages = options?.system
      ? [{ role: 'system', content: options.system }, ...messages]
      : messages;

    // The v1 surface routes by `model` (= deployment name) in the body; the
    // classic surface routes by the deployment in the URL path.
    const payload: Record<string, unknown> = {
      ...(this.v1 ? { model: this.config.deployment } : {}),
      messages: payloadMessages,
      // Newer models (GPT-5.x / reasoning) renamed this param; we adapt below.
      max_tokens: options?.maxTokens ?? this.config.maxTokens,
      temperature: options?.temperature ?? this.config.temperature,
      // Native JSON mode (Azure mirrors OpenAI's shape). Requires the word
      // "JSON" in the prompt, which every JSON caller already includes.
      ...(options?.json ? { response_format: { type: 'json_object' } } : {}),
    };

    // Up to two retries to repair the payload when the model rejects a
    // parameter: max_tokens -> max_completion_tokens, and dropping a
    // temperature value the model doesn't allow.
    for (let attempt = 0; attempt < 3; attempt++) {
      const res = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'api-key': this.config.apiKey,
          authorization: `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const json = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        return json.choices?.[0]?.message?.content ?? '';
      }

      const body = await res.text();
      if (res.status === 400 && this.repairPayload(payload, body)) {
        this.logger.warn(
          `Azure OpenAI rejected a parameter; retrying with adjusted payload`,
        );
        continue;
      }

      this.logger.error(
        `Azure OpenAI API ${res.status}: ${body.slice(0, 300)}`,
      );
      throw new Error(`Azure OpenAI API error ${res.status}`);
    }

    throw new Error('Azure OpenAI API error: payload rejected after retries');
  }

  /** Mutates `payload` to work around model-specific parameter rejections.
   *  Returns true if a change was made and the request is worth retrying. */
  private repairPayload(
    payload: Record<string, unknown>,
    body: string,
  ): boolean {
    if (body.includes('max_completion_tokens') && 'max_tokens' in payload) {
      payload.max_completion_tokens = payload.max_tokens;
      delete payload.max_tokens;
      return true;
    }
    if (body.includes('temperature') && 'temperature' in payload) {
      // Some models only support the default temperature; drop the override.
      delete payload.temperature;
      return true;
    }
    if (body.includes('response_format') && 'response_format' in payload) {
      // Deployment/api-version doesn't support JSON mode; drop it and rely on
      // the caller's JSON-repair pass instead.
      delete payload.response_format;
      return true;
    }
    return false;
  }
}

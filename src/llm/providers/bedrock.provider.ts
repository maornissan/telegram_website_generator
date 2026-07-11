import { Logger } from '@nestjs/common';
import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';

import type {
  LlmCompletionOptions,
  LlmMessage,
  LlmProvider,
} from '../llm.types';
import { ResponseInput } from 'openai/resources/responses/responses.js';

interface BedrockAiConfig {
  apiKey: string;
  model: string;
  isClaude: boolean;
  endpoint: string;
  project: string;
  maxTokens: number;
  temperature: number;
}

export class BedrockLlmProvider implements LlmProvider {
  readonly name = 'bedrock';
  readonly isReal = true;
  private readonly logger = new Logger(BedrockLlmProvider.name);

  constructor(private readonly config: BedrockAiConfig) {}

  async complete(
    messages: LlmMessage[],
    options?: LlmCompletionOptions,
  ): Promise<string> {
    if (this.config.isClaude) {
      try {
        const client = new Anthropic({
          baseURL: this.config.endpoint,
          apiKey: this.config.apiKey,
        });

        const response = await client.messages.create({
          model: this.config.model,
          max_tokens: this.config.maxTokens,
          system: [{ type: 'text', text: options?.system || '' }],
          messages: messages,
          stream: true,
          thinking: { type: 'adaptive', display: 'omitted' },
        });
        let fullText = '';
        for await (const event of response) {
          if (
            event.type === 'content_block_delta' &&
            event.delta.type === 'text_delta'
          ) {
            fullText += event.delta.text;
          }
        }
        return fullText;
      } catch (error) {
        this.logger.error('Bedrock Claude API error', error);
        throw error;
      }
    }
    try {
      const payloadMessages = options?.system
        ? [{ role: 'system', content: options.system }, ...messages]
        : messages;
      const client = new OpenAI({
        baseURL: this.config.endpoint,
        project: this.config.project,
        apiKey: this.config.apiKey,
      });

      const response = await client.responses.create({
        model: this.config.model,
        input: payloadMessages as ResponseInput,
      });
      return response.output_text ?? '';
    } catch (error) {
      this.logger.error('Bedrock API error', error);
      throw error;
    }
  }
}

import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppConfig } from '../config/configuration';
import { LlmService } from './llm.service';
import { LLM_PROVIDER, type LlmProvider } from './llm.types';
import { AnthropicProvider } from './providers/anthropic.provider';
import { AzureOpenAiLlmProvider } from './providers/azure-openai-llm.provider';
import { MockLlmProvider } from './providers/mock-llm.provider';
import { OpenAiLlmProvider } from './providers/openai-llm.provider';
import { BedrockLlmProvider } from './providers/bedrock.provider';
import { OpenRouterLlmProvider } from './providers/openrouter';

@Global()
@Module({
  providers: [
    {
      provide: LLM_PROVIDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>): LlmProvider => {
        const llm = config.get('llm', { infer: true });
        switch (llm.provider) {
          case 'anthropic':
            return new AnthropicProvider({
              apiKey: llm.anthropicApiKey!,
              model: llm.anthropicModel,
              maxTokens: llm.maxTokens,
              temperature: llm.temperature,
            });
          case 'openai':
            return new OpenAiLlmProvider({
              apiKey: llm.openaiApiKey!,
              model: llm.openaiModel,
              maxTokens: llm.maxTokens,
              temperature: llm.temperature,
            });
          case 'azure':
            return new AzureOpenAiLlmProvider({
              apiKey: llm.azureApiKey!,
              endpoint: llm.azureEndpoint!,
              deployment: llm.azureDeployment!,
              apiVersion: llm.azureApiVersion,
              maxTokens: llm.maxTokens,
              temperature: llm.temperature,
            });
          case 'bedrock':
            return new BedrockLlmProvider({
              apiKey: llm.bedrockApiKey!,
              model: llm.bedrockModel,
              endpoint: llm.bedrockEndpoint,
              project: llm.bedrockProject,
              maxTokens: llm.maxTokens,
              temperature: llm.temperature,
              isClaude: llm.bedrockIsClaude,
            });
          case 'openrouter':
            return new OpenRouterLlmProvider({
              apiKey: llm.openrouterApiKey!,
              model: llm.openrouterModel,
              maxTokens: llm.maxTokens,
              temperature: llm.temperature,
            });
          default:
            return new MockLlmProvider();
        }
      },
    },
    LlmService,
  ],
  exports: [LlmService],
})
export class LlmModule {}

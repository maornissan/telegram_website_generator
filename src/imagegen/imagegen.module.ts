import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppConfig } from '../config/configuration';
import { ImageGenService } from './imagegen.service';
import { IMAGEGEN_PROVIDER, type ImageGenProvider } from './imagegen.types';
import { AzureOpenAiImageGenProvider } from './providers/azure-openai-imagegen.provider';
import { MockImageGenProvider } from './providers/mock-imagegen.provider';
import { OpenAiImageGenProvider } from './providers/openai-imagegen.provider';

@Global()
@Module({
  providers: [
    {
      provide: IMAGEGEN_PROVIDER,
      inject: [ConfigService],
      useFactory: (
        config: ConfigService<AppConfig, true>,
      ): ImageGenProvider => {
        const cfg = config.get('imagegen', { infer: true });
        if (cfg.provider === 'openai' && cfg.openaiApiKey) {
          return new OpenAiImageGenProvider({
            apiKey: cfg.openaiApiKey,
            model: cfg.model,
          });
        }
        if (
          cfg.provider === 'azure' &&
          cfg.azureApiKey &&
          cfg.azureEndpoint &&
          cfg.azureDeployment
        ) {
          return new AzureOpenAiImageGenProvider({
            apiKey: cfg.azureApiKey,
            endpoint: cfg.azureEndpoint,
            deployment: cfg.azureDeployment,
            apiVersion: cfg.azureApiVersion,
          });
        }
        return new MockImageGenProvider();
      },
    },
    ImageGenService,
  ],
  exports: [ImageGenService],
})
export class ImageGenModule {}

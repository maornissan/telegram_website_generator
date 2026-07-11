import { Logger } from '@nestjs/common';
import { fallbackImage, resolveDimensions } from '../imagegen.util';
import type {
  GeneratedImage,
  ImageGenProvider,
  ImageGenRequest,
} from '../imagegen.types';

interface AzureOpenAiImageGenConfig {
  apiKey: string;
  /** Resource endpoint, e.g. https://my-resource.openai.azure.com */
  endpoint: string;
  /** Deployment name (the Azure equivalent of an OpenAI model id). */
  deployment: string;
  apiVersion: string;
}

/** Azure OpenAI Images API provider. Generates both brand logos and section
 *  photos. Shares OpenAI's request/response shape and authenticates with the
 *  `api-key` header. Supports both the classic deployment-routed endpoint and
 *  the newer OpenAI-compatible v1 surface (`.../openai/v1`), where the
 *  deployment is passed as `model` in the body. On any failure it returns a
 *  deterministic SVG fallback (logo wordmark or gradient placeholder), so an
 *  image is always produced and the pipeline never breaks. */
export class AzureOpenAiImageGenProvider implements ImageGenProvider {
  readonly name = 'azure';
  readonly isReal = true;
  private readonly logger = new Logger(AzureOpenAiImageGenProvider.name);
  private readonly endpoint: string;
  /** True for the OpenAI-compatible `/openai/v1` surface. */
  private readonly v1: boolean;

  constructor(private readonly config: AzureOpenAiImageGenConfig) {
    const base = config.endpoint.replace(/\/+$/, '');
    this.v1 = /\/openai\/v\d+$/.test(base);
    this.endpoint = this.v1
      ? `${base}/images/generations`
      : `${base}/openai/deployments/${config.deployment}` +
        `/images/generations?api-version=${config.apiVersion}`;
  }

  async generate(request: ImageGenRequest): Promise<GeneratedImage> {
    const { apiSize } = resolveDimensions(request.orientation, request.size);
    try {
      const res = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'api-key': this.config.apiKey,
          authorization: `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify({
          ...(this.v1 ? { model: this.config.deployment } : {}),
          prompt: request.prompt,
          n: 1,
          size: apiSize,
        }),
      });

      if (!res.ok) {
        const body = await res.text();
        throw new Error(
          `Azure OpenAI Images ${res.status}: ${body.slice(0, 200)}`,
        );
      }

      const json = (await res.json()) as {
        data?: Array<{ b64_json?: string; url?: string }>;
      };
      const item = json.data?.[0];
      if (item?.b64_json) {
        return {
          data: Buffer.from(item.b64_json, 'base64'),
          contentType: 'image/png',
          ext: 'png',
          generated: true,
        };
      }
      if (item?.url) {
        const img = await fetch(item.url);
        const data = Buffer.from(await img.arrayBuffer());
        return {
          data,
          contentType: img.headers.get('content-type') ?? 'image/png',
          ext: 'png',
          generated: true,
        };
      }
      throw new Error('Azure OpenAI Images returned no image');
    } catch (err) {
      this.logger.warn(
        `Image generation failed (${(err as Error).message}); using SVG fallback`,
      );
      return fallbackImage(request);
    }
  }
}

import { Logger } from '@nestjs/common';
import { fallbackImage, resolveDimensions } from '../imagegen.util';
import type {
  GeneratedImage,
  ImageGenProvider,
  ImageGenRequest,
} from '../imagegen.types';

interface OpenAiImageGenConfig {
  apiKey: string;
  model: string;
}

/** OpenAI Images API provider for both brand logos and section photos. On any
 *  failure it returns a deterministic SVG fallback (logo wordmark or gradient
 *  placeholder), so an image is always produced. */
export class OpenAiImageGenProvider implements ImageGenProvider {
  readonly name = 'openai';
  readonly isReal = true;
  private readonly logger = new Logger(OpenAiImageGenProvider.name);
  private readonly endpoint = 'https://api.openai.com/v1/images/generations';

  constructor(private readonly config: OpenAiImageGenConfig) {}

  async generate(request: ImageGenRequest): Promise<GeneratedImage> {
    const { apiSize } = resolveDimensions(request.orientation, request.size);
    try {
      const res = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify({
          model: this.config.model,
          prompt: request.prompt,
          n: 1,
          size: apiSize,
        }),
      });

      if (!res.ok) {
        const body = await res.text();
        throw new Error(`OpenAI Images ${res.status}: ${body.slice(0, 200)}`);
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
      throw new Error('OpenAI Images returned no image');
    } catch (err) {
      this.logger.warn(
        `Image generation failed (${(err as Error).message}); using SVG fallback`,
      );
      return fallbackImage(request);
    }
  }
}

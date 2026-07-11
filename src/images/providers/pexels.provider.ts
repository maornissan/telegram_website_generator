import { Logger } from '@nestjs/common';
import { extFromContentType } from '../ext.util';
import type {
  ImageBytes,
  ImageProvider,
  ImageResult,
  ImageSearchQuery,
} from '../image.types';

interface PexelsPhoto {
  width: number;
  height: number;
  alt: string;
  url: string;
  photographer: string;
  photographer_url: string;
  src: { original: string; large2x: string; large: string; medium: string };
}

/** Pexels search provider. */
export class PexelsProvider implements ImageProvider {
  readonly name = 'pexels';
  readonly isReal = true;
  private readonly logger = new Logger(PexelsProvider.name);

  constructor(private readonly apiKey: string) {}

  async search(query: ImageSearchQuery): Promise<ImageResult[]> {
    const url = new URL('https://api.pexels.com/v1/search');
    url.searchParams.set('query', query.query);
    url.searchParams.set('per_page', String(Math.min(query.count, 80)));
    if (query.orientation) {
      const map = {
        landscape: 'landscape',
        portrait: 'portrait',
        squarish: 'square',
      };
      url.searchParams.set('orientation', map[query.orientation]);
    }

    const res = await fetch(url, { headers: { Authorization: this.apiKey } });
    if (!res.ok) {
      this.logger.error(`Pexels search ${res.status}`);
      throw new Error(`Pexels API error ${res.status}`);
    }
    const json = (await res.json()) as { photos: PexelsPhoto[] };
    return json.photos.map((p) => ({
      url: p.src.large,
      thumbUrl: p.src.medium,
      width: p.width,
      height: p.height,
      alt: p.alt || query.query,
      query: query.query,
      provider: this.name,
      author: p.photographer,
      authorUrl: p.photographer_url,
      sourceUrl: p.url,
    }));
  }

  async fetchBytes(result: ImageResult): Promise<ImageBytes> {
    const res = await fetch(result.url);
    if (!res.ok) throw new Error(`Pexels download error ${res.status}`);
    const contentType = res.headers.get('content-type') ?? 'image/jpeg';
    const data = Buffer.from(await res.arrayBuffer());
    return { data, contentType, ext: extFromContentType(contentType) };
  }
}

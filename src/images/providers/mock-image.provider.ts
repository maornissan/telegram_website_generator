import { placeholderSvg } from '../placeholder.util';
import type {
  ImageBytes,
  ImageProvider,
  ImageResult,
  ImageSearchQuery,
} from '../image.types';

/** Offline provider: returns synthetic results and renders SVG placeholders. */
export class MockImageProvider implements ImageProvider {
  readonly name = 'mock';
  readonly isReal = false;

  search(query: ImageSearchQuery): Promise<ImageResult[]> {
    const dims = this.dims(query.orientation);
    return Promise.resolve(
      Array.from({ length: query.count }, (_, i) => ({
        url: '',
        width: dims.w,
        height: dims.h,
        alt: `${query.query} ${i + 1}`,
        query: query.query,
        provider: this.name,
        author: 'Mock Studio',
      })),
    );
  }

  fetchBytes(result: ImageResult): Promise<ImageBytes> {
    const svg = placeholderSvg({
      width: result.width ?? 1200,
      height: result.height ?? 800,
      label: result.query,
      seed: result.alt,
    });
    return Promise.resolve({
      data: Buffer.from(svg, 'utf8'),
      contentType: 'image/svg+xml',
      ext: 'svg',
    });
  }

  private dims(orientation?: string): { w: number; h: number } {
    if (orientation === 'portrait') return { w: 800, h: 1200 };
    if (orientation === 'squarish') return { w: 1000, h: 1000 };
    return { w: 1200, h: 800 };
  }
}

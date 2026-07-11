export type ImageOrientation = 'landscape' | 'portrait' | 'squarish';

export interface ImageSearchQuery {
  query: string;
  count: number;
  orientation?: ImageOrientation;
}

export interface ImageResult {
  /** Direct URL to the image bytes (empty for offline mock results). */
  url: string;
  thumbUrl?: string;
  width?: number;
  height?: number;
  alt: string;
  query: string;
  provider: string;
  author?: string;
  authorUrl?: string;
  /** Provider page for the photo (attribution). */
  sourceUrl?: string;
  /** Unsplash download-tracking endpoint, pinged on use per their guidelines. */
  trackUrl?: string;
}

export interface ImageBytes {
  data: Buffer;
  contentType: string;
  ext: string;
}

export interface ImageProvider {
  readonly name: string;
  readonly isReal: boolean;
  search(query: ImageSearchQuery): Promise<ImageResult[]>;
  /** Produce the actual bytes for a chosen result (download or synthesize). */
  fetchBytes(result: ImageResult): Promise<ImageBytes>;
}

export const IMAGE_PROVIDER = Symbol('IMAGE_PROVIDER');

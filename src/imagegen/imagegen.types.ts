import type { ImageOrientation } from '../images/image.types';

/** What a generated image will be used for. Drives the offline/error fallback:
 *  a logo gets a wordmark lockup, a photo gets a gradient placeholder. */
export type ImageGenPurpose = 'logo' | 'photo';

export interface ImageGenRequest {
  prompt: string;
  /** What the image is for; selects the fallback renderer. Defaults to 'logo'. */
  purpose?: ImageGenPurpose;
  /** Desired aspect for the raster output. Defaults to 'squarish'. */
  orientation?: ImageOrientation;
  /** Longest-edge pixel size for raster output (e.g. 1024). */
  size?: number;
  /** Human-readable label drawn on the photo placeholder fallback. */
  label?: string;
  /** Stable seed so placeholder fallbacks are deterministic per section. */
  seed?: string;
  brandName?: string;
  primaryColor?: string;
  accentColor?: string;
}

export interface GeneratedImage {
  data: Buffer;
  contentType: string;
  ext: string;
  /** True when produced by the real model; false for the SVG/placeholder
   *  fallback. Lets callers decide whether to record attribution / mark the
   *  run as having used a real provider. */
  generated: boolean;
}

export interface ImageGenProvider {
  readonly name: string;
  readonly isReal: boolean;
  generate(request: ImageGenRequest): Promise<GeneratedImage>;
}

export const IMAGEGEN_PROVIDER = Symbol('IMAGEGEN_PROVIDER');

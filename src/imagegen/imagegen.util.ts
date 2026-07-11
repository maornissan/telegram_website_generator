import type { ImageOrientation } from '../images/image.types';
import { placeholderSvg } from '../images/placeholder.util';
import { logoWordmarkSvg } from './logo-svg.util';
import type { GeneratedImage, ImageGenRequest } from './imagegen.types';

/** Map an orientation + longest-edge size to concrete pixel dimensions and the
 *  `WxH` string the OpenAI/Azure Images API expects. */
export function resolveDimensions(
  orientation: ImageOrientation = 'squarish',
  size = 1024,
): { width: number; height: number; apiSize: string } {
  // The Images API only accepts a fixed set of sizes; pick the closest aspect.
  if (orientation === 'landscape') {
    return { width: 1536, height: 1024, apiSize: '1536x1024' };
  }
  if (orientation === 'portrait') {
    return { width: 1024, height: 1536, apiSize: '1024x1536' };
  }
  return { width: size, height: size, apiSize: `${size}x${size}` };
}

/** The deterministic, dependency-free image returned when generation is
 *  unavailable (offline mock) or fails. A logo becomes a wordmark lockup; a
 *  photo becomes a gradient placeholder sized to the requested orientation. */
export function fallbackImage(request: ImageGenRequest): GeneratedImage {
  if (request.purpose === 'photo') {
    const { width, height } = resolveDimensions(
      request.orientation,
      request.size,
    );
    const svg = placeholderSvg({
      width,
      height,
      label: request.label ?? request.brandName ?? 'Image',
      seed: request.seed ?? request.prompt,
    });
    return {
      data: Buffer.from(svg, 'utf8'),
      contentType: 'image/svg+xml',
      ext: 'svg',
      generated: false,
    };
  }

  const svg = logoWordmarkSvg({
    brandName: request.brandName ?? 'Website',
    primaryColor: request.primaryColor,
    accentColor: request.accentColor,
  });
  return {
    data: Buffer.from(svg, 'utf8'),
    contentType: 'image/svg+xml',
    ext: 'svg',
    generated: false,
  };
}

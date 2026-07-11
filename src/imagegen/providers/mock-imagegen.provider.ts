import { fallbackImage } from '../imagegen.util';
import type {
  GeneratedImage,
  ImageGenProvider,
  ImageGenRequest,
} from '../imagegen.types';

/** Offline image generator: renders an SVG logo wordmark or a gradient photo
 *  placeholder, depending on the request purpose. */
export class MockImageGenProvider implements ImageGenProvider {
  readonly name = 'mock';
  readonly isReal = false;

  generate(request: ImageGenRequest): Promise<GeneratedImage> {
    return Promise.resolve(fallbackImage(request));
  }
}

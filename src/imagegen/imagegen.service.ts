import { Inject, Injectable } from '@nestjs/common';
import {
  IMAGEGEN_PROVIDER,
  type GeneratedImage,
  type ImageGenProvider,
  type ImageGenRequest,
} from './imagegen.types';

@Injectable()
export class ImageGenService {
  constructor(
    @Inject(IMAGEGEN_PROVIDER) private readonly provider: ImageGenProvider,
  ) {}

  get providerName(): string {
    return this.provider.name;
  }

  /** True when a real (non-mock) generation backend is configured. */
  get isReal(): boolean {
    return this.provider.isReal;
  }

  generate(request: ImageGenRequest): Promise<GeneratedImage> {
    return this.provider.generate(request);
  }
}

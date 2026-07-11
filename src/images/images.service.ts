import { Inject, Injectable } from '@nestjs/common';
import { withRetry } from '../common/utils/retry';
import {
  IMAGE_PROVIDER,
  type ImageBytes,
  type ImageProvider,
  type ImageResult,
  type ImageSearchQuery,
} from './image.types';

@Injectable()
export class ImagesService {
  constructor(
    @Inject(IMAGE_PROVIDER) private readonly provider: ImageProvider,
  ) {}

  get providerName(): string {
    return this.provider.name;
  }

  search(query: ImageSearchQuery): Promise<ImageResult[]> {
    return withRetry(() => this.provider.search(query), { retries: 2 });
  }

  fetchBytes(result: ImageResult): Promise<ImageBytes> {
    return withRetry(() => this.provider.fetchBytes(result), { retries: 2 });
  }
}

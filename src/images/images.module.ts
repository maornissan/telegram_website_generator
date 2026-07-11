import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppConfig } from '../config/configuration';
import { IMAGE_PROVIDER, type ImageProvider } from './image.types';
import { ImagesService } from './images.service';
import { MockImageProvider } from './providers/mock-image.provider';
import { PexelsProvider } from './providers/pexels.provider';
import { UnsplashProvider } from './providers/unsplash.provider';

@Global()
@Module({
  providers: [
    {
      provide: IMAGE_PROVIDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>): ImageProvider => {
        const images = config.get('images', { infer: true });
        switch (images.provider) {
          case 'unsplash':
            return new UnsplashProvider({
              accessKey: images.unsplashAccessKey!,
              applicationId: images.unsplashApplicationId,
              secretKey: images.unsplashSecretKey,
              appName: images.unsplashAppName,
            });
          case 'pexels':
            return new PexelsProvider(images.pexelsApiKey!);
          default:
            return new MockImageProvider();
        }
      },
    },
    ImagesService,
  ],
  exports: [ImagesService],
})
export class ImagesModule {}

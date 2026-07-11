export enum ImageSource {
  /** Fetch real photos from a stock provider (Unsplash/Pexels). */
  STOCK = 'stock',
  /** Generate images with an AI image model (OpenAI/Azure). */
  AI = 'ai',
}

export const IMAGE_SOURCE_LABELS: Record<ImageSource, string> = {
  [ImageSource.STOCK]: '📷 Stock photos',
  [ImageSource.AI]: '🤖 AI-generated',
};

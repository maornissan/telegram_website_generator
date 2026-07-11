import type { GenerationStatus } from '../common/enums/generation.enums';
import type { ImageSource } from '../common/enums/image-source.enum';
import type { OutputType } from '../common/enums/output-type.enum';

export interface GenerationSummary {
  jobId: string;
  status: GenerationStatus;
  outputDir: string;
  brandName: string;
  siteName: string;
  outputType: OutputType;
  language: string;
  contentPages: number;
  totalPages: number;
  images: number;
  imageSource: ImageSource;
  logoGenerated: boolean;
  totalFiles: number;
  durationMs: number;
  warnings: string[];
  error?: string;
  usedRealProviders: boolean;
}

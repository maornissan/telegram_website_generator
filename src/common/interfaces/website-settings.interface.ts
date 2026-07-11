import type { ImageSource } from '../enums/image-source.enum';
import type { OutputType } from '../enums/output-type.enum';
import type { WebsiteType } from '../enums/website-type.enum';

/** Plain, validated settings snapshot consumed by the agent pipeline. */
export interface WebsiteSettings {
  subject: string;
  /** User-provided company/brand name. Empty when not set — the pipeline then
   *  derives a brand name from the subject. */
  brandName: string;
  brief: string;
  pageCount: number;
  country: string;
  languageCode: string;
  languageName: string;
  direction: 'ltr' | 'rtl';
  imageSource: ImageSource;
  websiteType: WebsiteType;
  outputType: OutputType;
  primaryColor: string;
  accentColor: string;
}

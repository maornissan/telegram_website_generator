import type { ImageSource } from '../common/enums/image-source.enum';
import type { OutputType } from '../common/enums/output-type.enum';
import type { WebsiteType } from '../common/enums/website-type.enum';

/** Partial update applied to a project's settings from the bot UI. */
export interface SettingsPatch {
  subject?: string;
  brandName?: string;
  brief?: string;
  pageCount?: number;
  country?: string;
  imageSource?: ImageSource;
  websiteType?: WebsiteType;
  outputType?: OutputType;
  primaryColor?: string;
  accentColor?: string;
}

export interface SettingsValidation {
  ready: boolean;
  missing: string[];
}

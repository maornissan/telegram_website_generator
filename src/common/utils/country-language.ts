export interface LanguageInfo {
  /** ISO 639-1 code, e.g. "en". */
  code: string;
  /** English name of the language, e.g. "English". */
  name: string;
  /** Text direction. */
  direction: 'ltr' | 'rtl';
}

const DEFAULT: LanguageInfo = { code: 'en', name: 'English', direction: 'ltr' };

// Country (name or ISO-3166 alpha-2, case-insensitive) → primary language.
const COUNTRY_TO_LANGUAGE: Record<string, LanguageInfo> = {
  us: DEFAULT,
  'united states': DEFAULT,
  gb: DEFAULT,
  uk: DEFAULT,
  'united kingdom': DEFAULT,
  ca: DEFAULT,
  canada: DEFAULT,
  au: DEFAULT,
  australia: DEFAULT,
  ie: DEFAULT,
  ireland: DEFAULT,

  es: { code: 'es', name: 'Spanish', direction: 'ltr' },
  spain: { code: 'es', name: 'Spanish', direction: 'ltr' },
  mx: { code: 'es', name: 'Spanish', direction: 'ltr' },
  mexico: { code: 'es', name: 'Spanish', direction: 'ltr' },
  ar: { code: 'es', name: 'Spanish', direction: 'ltr' },
  argentina: { code: 'es', name: 'Spanish', direction: 'ltr' },

  fr: { code: 'fr', name: 'French', direction: 'ltr' },
  france: { code: 'fr', name: 'French', direction: 'ltr' },

  de: { code: 'de', name: 'German', direction: 'ltr' },
  germany: { code: 'de', name: 'German', direction: 'ltr' },
  at: { code: 'de', name: 'German', direction: 'ltr' },
  austria: { code: 'de', name: 'German', direction: 'ltr' },
  ch: { code: 'de', name: 'German', direction: 'ltr' },
  switzerland: { code: 'de', name: 'German', direction: 'ltr' },

  it: { code: 'it', name: 'Italian', direction: 'ltr' },
  italy: { code: 'it', name: 'Italian', direction: 'ltr' },

  pt: { code: 'pt', name: 'Portuguese', direction: 'ltr' },
  portugal: { code: 'pt', name: 'Portuguese', direction: 'ltr' },
  br: { code: 'pt', name: 'Portuguese', direction: 'ltr' },
  brazil: { code: 'pt', name: 'Portuguese', direction: 'ltr' },

  nl: { code: 'nl', name: 'Dutch', direction: 'ltr' },
  netherlands: { code: 'nl', name: 'Dutch', direction: 'ltr' },

  ru: { code: 'ru', name: 'Russian', direction: 'ltr' },
  russia: { code: 'ru', name: 'Russian', direction: 'ltr' },

  cn: { code: 'zh', name: 'Chinese', direction: 'ltr' },
  china: { code: 'zh', name: 'Chinese', direction: 'ltr' },

  jp: { code: 'ja', name: 'Japanese', direction: 'ltr' },
  japan: { code: 'ja', name: 'Japanese', direction: 'ltr' },

  kr: { code: 'ko', name: 'Korean', direction: 'ltr' },
  'south korea': { code: 'ko', name: 'Korean', direction: 'ltr' },

  in: { code: 'hi', name: 'Hindi', direction: 'ltr' },
  india: { code: 'hi', name: 'Hindi', direction: 'ltr' },

  il: { code: 'he', name: 'Hebrew', direction: 'rtl' },
  israel: { code: 'he', name: 'Hebrew', direction: 'rtl' },

  sa: { code: 'ar', name: 'Arabic', direction: 'rtl' },
  'saudi arabia': { code: 'ar', name: 'Arabic', direction: 'rtl' },
  ae: { code: 'ar', name: 'Arabic', direction: 'rtl' },
  'united arab emirates': { code: 'ar', name: 'Arabic', direction: 'rtl' },
  eg: { code: 'ar', name: 'Arabic', direction: 'rtl' },
  egypt: { code: 'ar', name: 'Arabic', direction: 'rtl' },
};

/** Resolve a country (name or ISO code) to its primary language. */
export function languageForCountry(
  country: string | undefined | null,
): LanguageInfo {
  if (!country) return DEFAULT;
  return COUNTRY_TO_LANGUAGE[country.trim().toLowerCase()] ?? DEFAULT;
}

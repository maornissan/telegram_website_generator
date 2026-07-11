import keyword_extractor from 'keyword-extractor';

/** The `language` option's type, recovered from the package's own typings
 *  (the `LanguageName` union itself is not exported). */
type ExtractorLanguage = NonNullable<
  Parameters<typeof keyword_extractor.extract>[1]
>['language'];

/**
 * ISO 639-1 codes for which `keyword-extractor` ships a stopword list.
 * @see node_modules/keyword-extractor/lib/stopwords
 */
const SUPPORTED = new Set(keyword_extractor.supported_language_codes);

/** Map a site language code to a stopword language the extractor supports,
 *  falling back to English so extraction never throws on an exotic locale. */
export function extractorLanguage(languageCode: string): ExtractorLanguage {
  const code = languageCode.slice(0, 2).toLowerCase();
  return (SUPPORTED.has(code) ? code : 'en') as ExtractorLanguage;
}

/**
 * Extract de-duplicated keywords from free text, ordered by first appearance.
 *
 * Stopwords are stripped using the list for `languageCode` (English fallback).
 * Single-character tokens and pure digits are dropped so the result is a clean
 * set of search-worthy terms (e.g. for building image queries).
 */
export function extractKeywords(text: string, languageCode = 'en'): string[] {
  if (!text.trim()) return [];
  return keyword_extractor
    .extract(text, {
      language: extractorLanguage(languageCode),
      remove_digits: true,
      return_changed_case: true,
      remove_duplicates: true,
      return_chained_words: true,
    })
    .filter((w) => w.length > 1);
}

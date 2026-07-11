/** Lowercase, ASCII, hyphen-separated slug suitable for files and URLs. */
export function slugify(input: string, fallback = 'page'): string {
  const slug = (input ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '') // strip diacritics
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || fallback;
}

/** Short random suffix for uniqueness. */
export function shortId(length = 6): string {
  return Math.random()
    .toString(36)
    .slice(2, 2 + length);
}

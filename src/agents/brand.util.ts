/** Derive a concise, presentable brand name from the website subject. */
export function deriveBrandName(subject: string): string {
  const cleaned = subject
    .replace(/\b(website|site|web|page|for|the|a|an|of|my)\b/gi, ' ')
    .replace(/[^A-Za-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const words = (cleaned || subject).split(/\s+/).slice(0, 3);
  const title = words
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
  return title.slice(0, 32) || 'Studio';
}

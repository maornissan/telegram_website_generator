export function escapeHtml(s: string): string {
  return String(s ?? '').replace(/[&<>"']/g, (c) =>
    c === '&'
      ? '&amp;'
      : c === '<'
        ? '&lt;'
        : c === '>'
          ? '&gt;'
          : c === '"'
            ? '&quot;'
            : '&#39;',
  );
}

/** Escape a string for safe embedding inside a single-quoted JS/TS literal. */
export function jsString(s: string): string {
  return JSON.stringify(String(s ?? ''));
}

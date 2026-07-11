const escapeXml = (s: string): string =>
  s.replace(/[<>&'"]/g, (c) =>
    c === '<'
      ? '&lt;'
      : c === '>'
        ? '&gt;'
        : c === '&'
          ? '&amp;'
          : c === "'"
            ? '&apos;'
            : '&quot;',
  );

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'W';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

/**
 * A tasteful horizontal logo lockup: a rounded icon badge with initials next to
 * a wordmark. Deterministic and dependency-free — the offline logo fallback.
 */
export function logoWordmarkSvg(opts: {
  brandName: string;
  primaryColor?: string;
  accentColor?: string;
}): string {
  const primary = opts.primaryColor ?? '#2563eb';
  const accent = opts.accentColor ?? '#7c3aed';
  const name = escapeXml(opts.brandName.slice(0, 24) || 'Website');
  const mono = initials(opts.brandName);
  const width = 600;
  const height = 180;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${name} logo">
  <defs>
    <linearGradient id="badge" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${primary}"/>
      <stop offset="1" stop-color="${accent}"/>
    </linearGradient>
  </defs>
  <rect x="30" y="40" width="100" height="100" rx="24" fill="url(#badge)"/>
  <text x="80" y="90" fill="#ffffff" font-family="system-ui, -apple-system, Segoe UI, sans-serif"
        font-size="48" font-weight="700" text-anchor="middle" dominant-baseline="central">${escapeXml(
          mono,
        )}</text>
  <text x="160" y="90" fill="#0f172a" font-family="system-ui, -apple-system, Segoe UI, sans-serif"
        font-size="52" font-weight="700" dominant-baseline="central">${name}</text>
</svg>`;
}

/** Deterministic hue from a string. */
function hueFromString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
  return h;
}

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

/**
 * A clean gradient SVG placeholder with a centered label. Used by the offline
 * mock image provider so the generated site is fully populated without network.
 */
export function placeholderSvg(opts: {
  width: number;
  height: number;
  label: string;
  seed?: string;
}): string {
  const { width, height, label } = opts;
  const seed = opts.seed ?? label;
  const hue = hueFromString(seed);
  const c1 = `hsl(${hue}, 62%, 58%)`;
  const c2 = `hsl(${(hue + 40) % 360}, 64%, 42%)`;
  const fontSize = Math.max(14, Math.round(Math.min(width, height) / 12));
  const safeLabel = escapeXml(label.slice(0, 40));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${safeLabel}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c1}"/>
      <stop offset="1" stop-color="${c2}"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#g)"/>
  <text x="50%" y="50%" fill="rgba(255,255,255,0.92)" font-family="system-ui, sans-serif"
        font-size="${fontSize}" font-weight="600" text-anchor="middle" dominant-baseline="middle">${safeLabel}</text>
</svg>`;
}

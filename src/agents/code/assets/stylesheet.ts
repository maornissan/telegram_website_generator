import type { DesignSystem } from '../../models';
import { designFromSeed } from '../../design/design.util';

/** Neutral palette per tone. Each is a tasteful, accessible base the brand
 *  colours sit on top of. */
interface Palette {
  ink: string;
  muted: string;
  bg: string;
  bgSoft: string;
  border: string;
  bodyText: string;
  /** Footer surface. */
  footerBg: string;
  footerInk: string;
  footerText: string;
  footerLine: string;
  /** Header backdrop (semi-transparent). */
  headerBg: string;
}

const PALETTES: Record<DesignSystem['tone'], Palette> = {
  light: {
    ink: '#0f172a',
    muted: '#64748b',
    bg: '#ffffff',
    bgSoft: '#f8fafc',
    border: '#e2e8f0',
    bodyText: '#334155',
    footerBg: '#0f172a',
    footerInk: '#ffffff',
    footerText: '#cbd5e1',
    footerLine: '#1e293b',
    headerBg: 'rgba(255,255,255,.9)',
  },
  dark: {
    ink: '#f1f5f9',
    muted: '#94a3b8',
    bg: '#0b1120',
    bgSoft: '#111a2e',
    border: '#243049',
    bodyText: '#cbd5e1',
    footerBg: '#060a14',
    footerInk: '#ffffff',
    footerText: '#94a3b8',
    footerLine: '#1e293b',
    headerBg: 'rgba(11,17,32,.85)',
  },
  warm: {
    ink: '#2a1f17',
    muted: '#8a7461',
    bg: '#fdfbf7',
    bgSoft: '#f6efe6',
    border: '#e8ddcd',
    bodyText: '#4a3c30',
    footerBg: '#2a1f17',
    footerInk: '#fdfbf7',
    footerText: '#d8c9b6',
    footerLine: '#43342770',
    headerBg: 'rgba(253,251,247,.9)',
  },
  cool: {
    ink: '#0d1f2d',
    muted: '#5b7286',
    bg: '#f7fafc',
    bgSoft: '#eaf1f6',
    border: '#d4e0e9',
    bodyText: '#33495a',
    footerBg: '#0d1f2d',
    footerInk: '#f7fafc',
    footerText: '#aebfcd',
    footerLine: '#16304370',
    headerBg: 'rgba(247,250,252,.9)',
  },
};

const RADIUS: Record<DesignSystem['shape'], string> = {
  sharp: '0px',
  soft: '8px',
  rounded: '16px',
  pill: '24px',
};

const BTN_RADIUS: Record<DesignSystem['buttonShape'], string> = {
  pill: '999px',
  rounded: '12px',
  square: '4px',
};

/** Vertical section padding + grid gap per density. */
const DENSITY: Record<DesignSystem['density'], { pad: string; gap: string }> = {
  compact: { pad: '52px', gap: '18px' },
  normal: { pad: '72px', gap: '22px' },
  spacious: { pad: '104px', gap: '30px' },
};

/** Build the Google Fonts stylesheet @import for the chosen pairing. */
function fontImport(d: DesignSystem): string {
  const fam = (name: string, weights: number[]): string =>
    `family=${name.replace(/ /g, '+')}:wght@${[...new Set(weights)]
      .sort((a, b) => a - b)
      .join(';')}`;
  const families =
    d.fonts.heading === d.fonts.body
      ? fam(d.fonts.heading, [
          ...d.fonts.headingWeights,
          ...d.fonts.bodyWeights,
        ])
      : `${fam(d.fonts.heading, d.fonts.headingWeights)}&${fam(
          d.fonts.body,
          d.fonts.bodyWeights,
        )}`;
  return `@import url('https://fonts.googleapis.com/css2?${families}&display=swap');`;
}

/** Card surface rules, keyed by card style. */
function cardCss(d: DesignSystem, p: Palette): string {
  switch (d.cardStyle) {
    case 'elevated':
      return `background: ${p.bg}; border: 1px solid ${p.border}; box-shadow: 0 10px 30px -12px rgba(2,6,23,.22);`;
    case 'bordered':
      return `background: ${p.bg}; border: 1px solid var(--primary);`;
    case 'flat':
      return `background: ${p.bgSoft}; border: 1px solid transparent;`;
    case 'soft':
    default:
      return `background: ${p.bgSoft}; border: 1px solid ${p.border};`;
  }
}

/** Header chrome rules, keyed by header style. */
function headerCss(d: DesignSystem, p: Palette): string {
  switch (d.headerStyle) {
    case 'solid':
      return `background: var(--primary); border-bottom: 0;`;
    case 'bordered':
      return `background: ${p.headerBg}; backdrop-filter: blur(8px); border-bottom: 2px solid var(--ink);`;
    case 'centered':
      return `background: ${p.headerBg}; backdrop-filter: blur(8px); border-bottom: 1px solid var(--border);`;
    case 'minimal':
    default:
      return `background: ${p.headerBg}; backdrop-filter: blur(8px); border-bottom: 1px solid var(--border);`;
  }
}

/**
 * Generate the site stylesheet, themed by the brand palette AND the per-site
 * design system (fonts, tone, shapes, density, and hero/header/card layout
 * variants). Shared verbatim by the static and Next.js targets. When no design
 * is supplied (older callers / safety), a stable seeded default is used so the
 * output is always complete.
 */
export function buildStylesheet(
  primary: string,
  accent: string,
  design?: DesignSystem,
): string {
  const d = design ?? designFromSeed(0);
  const p = PALETTES[d.tone];
  const radius = RADIUS[d.shape];
  const btnRadius = BTN_RADIUS[d.buttonShape];
  const { pad, gap } = DENSITY[d.density];
  const headingTransform = d.uppercaseHeadings
    ? 'text-transform: uppercase; letter-spacing: .04em;'
    : '';

  // Hero alignment varies the whole opening band's proportions.
  const heroAlign =
    d.heroLayout === 'centered'
      ? `text-align: center; margin-inline: auto;`
      : `text-align: start;`;
  const heroContainerWidth =
    d.heroLayout === 'split' ? 'min(760px, 60%)' : '760px';
  const heroActionsJustify =
    d.heroLayout === 'centered' ? 'center' : 'flex-start';

  return `${fontImport(d)}
:root {
  --primary: ${primary};
  --accent: ${accent};
  --ink: ${p.ink};
  --muted: ${p.muted};
  --bg: ${p.bg};
  --bg-soft: ${p.bgSoft};
  --border: ${p.border};
  --radius: ${radius};
  --btn-radius: ${btnRadius};
  --maxw: ${d.maxWidth}px;
  --section-pad: ${pad};
  --gap: ${gap};
  --font-heading: '${d.fonts.heading}', Georgia, serif;
  --font-body: '${d.fonts.body}', system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
}
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0;
  font-family: var(--font-body);
  color: var(--ink);
  background: var(--bg);
  line-height: 1.6;
}
img { max-width: 100%; display: block; }
a { color: var(--primary); text-decoration: none; }
a:hover { text-decoration: underline; }
.container { max-width: var(--maxw); margin: 0 auto; padding: 0 20px; }
h1, h2, h3 { line-height: 1.15; color: var(--ink); font-family: var(--font-heading); font-weight: 700; }
h1 { font-size: clamp(2rem, 5vw, 3.25rem); margin: 0 0 .5rem; }
h2 { font-size: clamp(1.5rem, 3vw, 2.1rem); margin: 0 0 1rem; }
p { color: ${p.bodyText}; }
.muted { color: var(--muted); }

/* Header */
.site-header {
  position: sticky; top: 0; z-index: 50;
  ${headerCss(d, p)}
}
.site-header .container { display: flex; align-items: center; justify-content: ${
    d.headerStyle === 'centered' ? 'center' : 'space-between'
  }; gap: 18px; height: 68px; }
.brand { display: flex; align-items: center; gap: 10px; font-weight: 700; font-size: 1.1rem; color: ${
    d.headerStyle === 'solid' ? '#fff' : 'var(--ink)'
  }; font-family: var(--font-heading); }
.brand img { height: 34px; width: auto; }
.nav { display: flex; gap: 22px; align-items: center; ${
    d.headerStyle === 'centered' ? 'flex: 1; justify-content: center;' : ''
  } }
.nav a { color: ${
    d.headerStyle === 'solid' ? 'rgba(255,255,255,.92)' : p.bodyText
  }; font-weight: 500; }
.nav a:hover { color: ${
    d.headerStyle === 'solid' ? '#fff' : 'var(--primary)'
  }; text-decoration: none; }
.nav-toggle { display: none; background: none; border: 0; font-size: 1.5rem; cursor: pointer; color: ${
    d.headerStyle === 'solid' ? '#fff' : 'var(--ink)'
  }; }

/* Buttons */
.btn {
  display: inline-block; padding: 12px 24px; border-radius: var(--btn-radius);
  background: var(--primary); color: #fff; font-weight: 600; border: 0; cursor: pointer;
}
.btn:hover { text-decoration: none; filter: brightness(1.05); }
.btn.secondary { background: transparent; color: var(--primary); border: 1px solid var(--primary); }

/* Sections */
section { padding: var(--section-pad) 0; }
${
  d.alternateSections
    ? `section:nth-of-type(even) { background: var(--bg-soft); }`
    : `/* uniform section backgrounds for this design */`
}
.section-head { max-width: 720px; margin-bottom: 36px; }
.section-head.center { margin-inline: auto; text-align: center; }
.section-head h2 { ${headingTransform} }

/* Hero */
.hero { position: relative; overflow: hidden; color: #fff; padding: calc(var(--section-pad) + 48px) 0; background: linear-gradient(120deg, var(--primary), var(--accent)); background-size: 200% 200%; }
.hero .container { position: relative; z-index: 2; max-width: ${heroContainerWidth}; ${heroAlign} }
.hero h1, .hero p { color: #fff; }
.hero p { font-size: 1.2rem; opacity: .95; }
.hero .actions { margin-top: 22px; display: flex; gap: 12px; flex-wrap: wrap; justify-content: ${heroActionsJustify}; }
.hero .btn { background: #fff; color: var(--primary); }

/* Parallax image hero — a dedicated media layer behind a legibility overlay so
   JS can translate the photo on scroll without dragging the text with it. The
   layer is inset beyond the section edges to leave travel room for the shift. */
.hero.has-image { background: #0b1120; }
.hero .hero-media {
  position: absolute; inset: -14% 0; z-index: 0;
  background-size: cover; background-position: center; background-repeat: no-repeat;
  will-change: transform; transform: translateZ(0);
}
.hero .hero-overlay {
  position: absolute; inset: 0; z-index: 1;
  background: linear-gradient(120deg, rgba(15,23,42,.66), rgba(15,23,42,.40));
}
/* Soft floating orbs enrich the gradient (image-free) hero so it never reads
   as a flat colour band. Purely decorative. */
.hero:not(.has-image)::before,
.hero:not(.has-image)::after {
  content: ""; position: absolute; z-index: 1; border-radius: 50%; pointer-events: none;
  background: radial-gradient(circle at 35% 30%, rgba(255,255,255,.22), transparent 70%);
}
.hero:not(.has-image)::before { width: 440px; height: 440px; top: -130px; right: -90px; }
.hero:not(.has-image)::after { width: 320px; height: 320px; bottom: -140px; left: -70px; }

/* Grids & cards */
.grid { display: grid; gap: var(--gap); grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); }
.card { ${cardCss(d, p)} border-radius: var(--radius); padding: 24px; overflow: hidden; display: flex; flex-direction: column; }
.card h3 { margin: 0 0 .4rem; }
.card p { margin: 0; }
.stat { text-align: center; }
.stat .num { font-size: 2.4rem; font-weight: 800; color: var(--primary); font-family: var(--font-heading); }

/* Media cards — every card in the grid carries its own image, bled to the card
   edges at the top so the grid reads as one deliberate, aligned set. */
.cards-media .card { padding: 0; }
.cards-media .card h3 { margin: 18px 24px .4rem; }
.cards-media .card p { margin: 0 24px 24px; }
.card-media { margin: 0; }
.card-media img { width: 100%; height: 190px; object-fit: cover; display: block; border-radius: 0; }

/* Icon cards — the uniform fallback for concept grids (features, services,
   pricing…) so each card has a consistent visual anchor instead of a photo. */
.card-icon {
  display: inline-flex; align-items: center; justify-content: center;
  width: 52px; height: 52px; margin-bottom: 18px; border-radius: var(--radius);
  background: color-mix(in srgb, var(--primary) 12%, transparent);
  color: var(--primary); font-size: 1.5rem; line-height: 1;
}

/* Gallery */
.gallery { display: grid; gap: 14px; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); }
.gallery img { width: 100%; height: 220px; object-fit: cover; border-radius: var(--radius); }

/* Lists */
.checks { list-style: none; padding: 0; }
.checks li { padding-left: 28px; position: relative; margin-bottom: 8px; }
.checks li::before { content: "\\2713"; position: absolute; left: 0; color: var(--primary); font-weight: 800; }

/* FAQ */
.faq details { border: 1px solid var(--border); border-radius: ${radius}; padding: 14px 18px; margin-bottom: 10px; background: var(--bg-soft); }
.faq summary { font-weight: 600; cursor: pointer; }

/* Contact */
.contact-form { display: grid; gap: 12px; max-width: 520px; }
.contact-form input, .contact-form textarea {
  padding: 12px 14px; border: 1px solid var(--border); border-radius: ${radius}; font: inherit; background: var(--bg); color: var(--ink);
}

/* Footer */
.site-footer { background: ${p.footerBg}; color: ${p.footerText}; padding: 48px 0 28px; }
.site-footer a { color: ${p.footerText}; }
.site-footer .cols { display: grid; gap: 24px; grid-template-columns: 2fr 1fr 1fr; }
.site-footer h4 { color: ${p.footerInk}; margin: 0 0 10px; font-family: var(--font-heading); }
.site-footer .fine { border-top: 1px solid ${p.footerLine}; margin-top: 28px; padding-top: 18px; font-size: .85rem; color: var(--muted); }

/* ── Motion & animation ──────────────────────────────────────────────────
   All effects are progressive enhancement: they only engage once the script
   adds .js to <html>, so content is fully visible with JS disabled, and they
   are fully disabled under prefers-reduced-motion below. */

/* Animated gradient drift on the image-free hero. */
@keyframes hero-pan { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
.js .hero:not(.has-image) { animation: hero-pan 18s ease-in-out infinite; }

/* Slow drift for the decorative hero orbs. */
@keyframes orb-float { 0% { transform: translate(0,0); } 50% { transform: translate(0,-26px); } 100% { transform: translate(0,0); } }
.js .hero:not(.has-image)::before { animation: orb-float 9s ease-in-out infinite; }
.js .hero:not(.has-image)::after { animation: orb-float 11s ease-in-out infinite reverse; }

/* Hero content rises in on load. */
@keyframes hero-rise { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: none; } }
.js .hero .container > * { animation: hero-rise .8s cubic-bezier(.22,.61,.36,1) backwards; }
.js .hero .container > *:nth-child(2) { animation-delay: .12s; }
.js .hero .container > *:nth-child(3) { animation-delay: .24s; }

/* Scroll-reveal: elements start hidden and slide/fade in when observed. */
.js [data-reveal] { opacity: 0; transform: translateY(28px); transition: opacity .7s ease, transform .7s cubic-bezier(.22,.61,.36,1); will-change: opacity, transform; }
.js [data-reveal].is-visible { opacity: 1; transform: none; }
/* Stagger children of a revealed grid for a cascading entrance. */
.js .grid[data-reveal] .card { opacity: 0; transform: translateY(22px); transition: opacity .6s ease, transform .6s cubic-bezier(.22,.61,.36,1); }
.js .grid[data-reveal].is-visible .card { opacity: 1; transform: none; }
.js .grid[data-reveal].is-visible .card:nth-child(2) { transition-delay: .07s; }
.js .grid[data-reveal].is-visible .card:nth-child(3) { transition-delay: .14s; }
.js .grid[data-reveal].is-visible .card:nth-child(4) { transition-delay: .21s; }
.js .grid[data-reveal].is-visible .card:nth-child(5) { transition-delay: .28s; }
.js .grid[data-reveal].is-visible .card:nth-child(6) { transition-delay: .35s; }

/* Card hover lift. */
.card { transition: transform .3s ease, box-shadow .3s ease; }
.cards-media .card:hover, .cards-icon .card:hover { transform: translateY(-6px); box-shadow: 0 18px 40px -18px rgba(2,6,23,.34); }
/* Image zoom inside media cards and the gallery. */
.card-media { overflow: hidden; }
.card-media img { transition: transform .5s ease; }
.cards-media .card:hover .card-media img { transform: scale(1.06); }
.gallery img { transition: transform .5s ease, box-shadow .3s ease; }
.gallery img:hover { transform: scale(1.04); box-shadow: 0 16px 36px -16px rgba(2,6,23,.4); }

/* Header gains depth once the page scrolls. */
.site-header { transition: box-shadow .3s ease, background-color .3s ease; }
.site-header.scrolled { box-shadow: 0 8px 30px -16px rgba(2,6,23,.45); }

/* Button press feedback. */
.btn { transition: filter .2s ease, transform .15s ease, box-shadow .2s ease; }
.btn:hover { transform: translateY(-2px); box-shadow: 0 10px 24px -12px rgba(2,6,23,.5); }
.btn:active { transform: translateY(0); }

/* Respect users who prefer less motion: drop every animation and reveal. */
@media (prefers-reduced-motion: reduce) {
  .js [data-reveal], .js .grid[data-reveal] .card { opacity: 1; transform: none; transition: none; }
  .js .hero:not(.has-image),
  .js .hero:not(.has-image)::before,
  .js .hero:not(.has-image)::after,
  .js .hero .container > * { animation: none; }
  .hero .hero-media { transform: none !important; }
  * { scroll-behavior: auto; }
}

/* RTL */
[dir="rtl"] .checks li { padding-left: 0; padding-right: 28px; }
[dir="rtl"] .checks li::before { left: auto; right: 0; }

@media (max-width: 760px) {
  .nav { position: fixed; inset: 68px 0 auto 0; flex-direction: column; background: var(--bg); padding: 18px 20px; border-bottom: 1px solid var(--border); display: none; }
  .nav.open { display: flex; }
  .nav a { color: var(--ink); }
  .nav-toggle { display: block; }
  .site-footer .cols { grid-template-columns: 1fr; }
}
`;
}

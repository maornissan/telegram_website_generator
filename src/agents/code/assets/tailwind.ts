import type { AnimationPreset, WebsiteDesignDoc } from '../../models';

/* Turns a WebsiteDesignDoc into the two things the STATIC target needs to run
 * Tailwind with no build step:
 *   1. buildTailwindConfig — an inline `tailwind.config = {…}` script for the
 *      Play CDN, mapping the doc's tokens onto Tailwind's theme (custom colours,
 *      fonts, radii, shadows, max-width, keyframes and animations). This is what
 *      lets the markup use token-named utilities like `bg-primary-600`,
 *      `rounded-card`, `shadow-xl`, `animate-fade-in-up`, `max-w-content`.
 *   2. buildTailwindLayer — a tiny hand-written CSS layer for the few effects
 *      utilities can't express: the Google-Fonts @import, base body colours,
 *      scroll-reveal start states, the parallax hero media layer, and the
 *      prefers-reduced-motion escape hatch. */

/** Build the Google Fonts @import URL for the doc's heading+body pairing. */
function fontImport(doc: WebsiteDesignDoc): string {
  const { fonts } = doc.tokens;
  const fam = (name: string, weights: number[]): string =>
    `family=${name.replace(/ /g, '+')}:wght@${[...new Set(weights)]
      .sort((a, b) => a - b)
      .join(';')}`;
  const families =
    fonts.heading === fonts.body
      ? fam(fonts.heading, [...fonts.headingWeights, ...fonts.bodyWeights])
      : `${fam(fonts.heading, fonts.headingWeights)}&${fam(
          fonts.body,
          fonts.bodyWeights,
        )}`;
  return `@import url('https://fonts.googleapis.com/css2?${families}&display=swap');`;
}

/** Serialise the animation presets into Tailwind `keyframes`/`animation` maps. */
function animationTheme(presets: AnimationPreset[]): {
  keyframes: Record<string, Record<string, Record<string, string>>>;
  animation: Record<string, string>;
} {
  const keyframes: Record<string, Record<string, Record<string, string>>> = {};
  const animation: Record<string, string> = {};
  for (const p of presets) {
    keyframes[p.name] = p.keyframes;
    animation[p.name] = p.value;
  }
  return { keyframes, animation };
}

/**
 * The inline Tailwind config object (as a browser `<script>` body) for the Play
 * CDN. Everything the markup references by token name is declared here.
 */
export function buildTailwindConfig(doc: WebsiteDesignDoc): string {
  const t = doc.tokens;
  const { keyframes, animation } = animationTheme(doc.animations);

  const theme = {
    extend: {
      colors: {
        primary: t.colors.primary,
        accent: t.colors.accent,
        neutral: t.colors.neutral,
        // Flattened semantic aliases so classes stay short (bg-bg-surface,
        // text-text-muted, etc.).
        bg: {
          default: t.colors.background.default,
          surface: t.colors.background.surface,
          elevated: t.colors.background.elevated,
        },
        text: {
          primary: t.colors.text.primary,
          secondary: t.colors.text.secondary,
          muted: t.colors.text.muted,
          inverse: t.colors.text.inverse,
        },
        footer: {
          DEFAULT: t.colors.footer.bg,
          bg: t.colors.footer.bg,
          heading: t.colors.footer.heading,
          text: t.colors.footer.text,
          line: t.colors.footer.line,
        },
        success: t.colors.semantic.success,
        warning: t.colors.semantic.warning,
        error: t.colors.semantic.error,
        info: t.colors.semantic.info,
      },
      fontFamily: {
        heading: t.fonts.headingStack.split(',').map((s) => s.trim()),
        body: t.fonts.bodyStack.split(',').map((s) => s.trim()),
      },
      borderRadius: {
        card: t.radius.card,
        btn: t.radius.button,
        input: t.radius.input,
        image: t.radius.image,
      },
      boxShadow: {
        card: t.shadows.md,
        lg: t.shadows.lg,
        xl: t.shadows.xl,
        glow: t.shadows.glow,
      },
      maxWidth: { content: t.maxWidth },
      spacing: { 'section-y': t.rhythm.sectionY, gap: t.rhythm.gap },
      keyframes,
      animation,
    },
  };

  return `tailwind.config = {
  theme: ${JSON.stringify(theme, null, 2)}
};`;
}

/**
 * The small hand-written CSS layer that complements Tailwind: font import, base
 * body defaults, scroll-reveal + parallax mechanics, and reduced-motion. Kept
 * intentionally tiny — everything else is expressed as utility classes.
 */
export function buildTailwindLayer(doc: WebsiteDesignDoc): string {
  return `${fontImport(doc)}

/* Base defaults not worth a utility on every element. */
html { scroll-behavior: smooth; }
body { font-family: ${doc.tokens.fonts.bodyStack}; background: ${doc.tokens.colors.background.default}; color: ${doc.tokens.colors.text.primary}; }
h1, h2, h3, h4 { font-family: ${doc.tokens.fonts.headingStack}; }
img { max-width: 100%; display: block; }

/* Scroll-reveal: elements start hidden and slide/fade in when observed. Gated
   behind .js so the page is fully visible without JavaScript. */
.js [data-reveal] { opacity: 0; transform: translateY(28px); transition: opacity .7s ease, transform .7s cubic-bezier(.22,.61,.36,1); will-change: opacity, transform; }
.js [data-reveal].is-visible { opacity: 1; transform: none; }
/* Stagger children of a revealed grid for a cascading entrance. */
.js [data-reveal-group].is-visible > * { animation: fade-in-up .6s cubic-bezier(.22,.61,.36,1) both; }
.js [data-reveal-group].is-visible > *:nth-child(2) { animation-delay: .07s; }
.js [data-reveal-group].is-visible > *:nth-child(3) { animation-delay: .14s; }
.js [data-reveal-group].is-visible > *:nth-child(4) { animation-delay: .21s; }
.js [data-reveal-group].is-visible > *:nth-child(5) { animation-delay: .28s; }
.js [data-reveal-group].is-visible > *:nth-child(6) { animation-delay: .35s; }

/* Parallax hero media layer — translated by the script on scroll, inset beyond
   the section edges to leave travel room. */
.hero-media { position: absolute; inset: -14% 0; background-size: cover; background-position: center; will-change: transform; transform: translateZ(0); }

/* Header depth on scroll. */
.site-header { transition: box-shadow .3s ease, background-color .3s ease; }
.site-header.scrolled { box-shadow: ${doc.tokens.shadows.lg}; }

/* Media-card image zoom on hover. */
.card-media img { transition: transform .5s ease; }
.card-media:hover img { transform: scale(1.06); }

@media (prefers-reduced-motion: reduce) {
  .js [data-reveal], .js [data-reveal-group] > * { opacity: 1 !important; transform: none !important; animation: none !important; transition: none !important; }
  .hero-media { transform: none !important; }
  * { scroll-behavior: auto; }
}
`;
}

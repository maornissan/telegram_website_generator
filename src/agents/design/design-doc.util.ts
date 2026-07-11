import type {
  AnimationPreset,
  ColorScale,
  ComponentPresets,
  DesignSystem,
  DesignTokens,
  WebsiteDesignDoc,
} from '../models';

/* Build a rich, token-driven WebsiteDesignDoc from the (AI- or seed-chosen)
 * DesignSystem plus the brand colours. This is the single source of truth the
 * Tailwind renderer interprets — colour scales, radii, shadows, spacing rhythm,
 * font stacks, reusable component class presets, and keyframe animations. */

/* ── Colour maths ──────────────────────────────────────────────────────────
 * The user picks two brand colours (primary, accent). Tailwind wants a tonal
 * 50→900 scale per colour, so we derive one by mixing the base toward white for
 * the light steps and toward black for the dark steps. The base sits at 500. */

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function parseHex(hex: string): Rgb {
  let h = hex.trim().replace(/^#/, '');
  if (h.length === 3) {
    h = h
      .split('')
      .map((c) => c + c)
      .join('');
  }
  const n = parseInt(h, 16);
  if (h.length !== 6 || Number.isNaN(n)) return { r: 59, g: 130, b: 246 }; // #3B82F6
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function toHex({ r, g, b }: Rgb): string {
  const c = (v: number): string =>
    Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

/** Linear blend of two colours; t=0 → a, t=1 → b. */
function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return {
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  };
}

const WHITE: Rgb = { r: 255, g: 255, b: 255 };
const BLACK: Rgb = { r: 0, g: 0, b: 0 };

/** Derive a full 50→900 tonal scale from a single base colour (base = 500). */
export function scaleFromHex(hex: string): ColorScale {
  const base = parseHex(hex);
  // How far each step is mixed toward white (light) or black (dark).
  const towardWhite = { 50: 0.92, 100: 0.82, 200: 0.66, 300: 0.46, 400: 0.24 };
  const towardBlack = { 600: 0.14, 700: 0.3, 800: 0.46, 900: 0.62 };
  return {
    50: toHex(mix(base, WHITE, towardWhite[50])),
    100: toHex(mix(base, WHITE, towardWhite[100])),
    200: toHex(mix(base, WHITE, towardWhite[200])),
    300: toHex(mix(base, WHITE, towardWhite[300])),
    400: toHex(mix(base, WHITE, towardWhite[400])),
    500: toHex(base),
    600: toHex(mix(base, BLACK, towardBlack[600])),
    700: toHex(mix(base, BLACK, towardBlack[700])),
    800: toHex(mix(base, BLACK, towardBlack[800])),
    900: toHex(mix(base, BLACK, towardBlack[900])),
  };
}

/* ── Tone-driven neutrals & surfaces ─────────────────────────────────────── */

interface ToneNeutrals {
  neutral: ColorScale;
  background: { default: string; surface: string; elevated: string };
  text: { primary: string; secondary: string; muted: string; inverse: string };
  footer: { bg: string; heading: string; text: string; line: string };
}

const TONE_NEUTRALS: Record<DesignSystem['tone'], ToneNeutrals> = {
  light: {
    neutral: {
      50: '#f8fafc',
      100: '#f1f5f9',
      200: '#e2e8f0',
      300: '#cbd5e1',
      400: '#94a3b8',
      500: '#64748b',
      600: '#475569',
      700: '#334155',
      800: '#1e293b',
      900: '#0f172a',
    },
    background: { default: '#ffffff', surface: '#f8fafc', elevated: '#ffffff' },
    text: {
      primary: '#0f172a',
      secondary: '#334155',
      muted: '#64748b',
      inverse: '#ffffff',
    },
    footer: {
      bg: '#0f172a',
      heading: '#ffffff',
      text: '#cbd5e1',
      line: '#1e293b',
    },
  },
  dark: {
    neutral: {
      50: '#0b1120',
      100: '#111a2e',
      200: '#1e293b',
      300: '#243049',
      400: '#475569',
      500: '#64748b',
      600: '#94a3b8',
      700: '#cbd5e1',
      800: '#e2e8f0',
      900: '#f1f5f9',
    },
    background: { default: '#0b1120', surface: '#111a2e', elevated: '#16203a' },
    text: {
      primary: '#f1f5f9',
      secondary: '#cbd5e1',
      muted: '#94a3b8',
      inverse: '#0b1120',
    },
    footer: {
      bg: '#060a14',
      heading: '#ffffff',
      text: '#94a3b8',
      line: '#1e293b',
    },
  },
  warm: {
    neutral: {
      50: '#fdfbf7',
      100: '#f6efe6',
      200: '#e8ddcd',
      300: '#d8c9b6',
      400: '#b7a087',
      500: '#8a7461',
      600: '#6b5847',
      700: '#4a3c30',
      800: '#352a20',
      900: '#2a1f17',
    },
    background: { default: '#fdfbf7', surface: '#f6efe6', elevated: '#ffffff' },
    text: {
      primary: '#2a1f17',
      secondary: '#4a3c30',
      muted: '#8a7461',
      inverse: '#fdfbf7',
    },
    footer: {
      bg: '#2a1f17',
      heading: '#fdfbf7',
      text: '#d8c9b6',
      line: '#433427',
    },
  },
  cool: {
    neutral: {
      50: '#f7fafc',
      100: '#eaf1f6',
      200: '#d4e0e9',
      300: '#b8ccda',
      400: '#8aa6ba',
      500: '#5b7286',
      600: '#455a6b',
      700: '#33495a',
      800: '#1e3443',
      900: '#0d1f2d',
    },
    background: { default: '#f7fafc', surface: '#eaf1f6', elevated: '#ffffff' },
    text: {
      primary: '#0d1f2d',
      secondary: '#33495a',
      muted: '#5b7286',
      inverse: '#f7fafc',
    },
    footer: {
      bg: '#0d1f2d',
      heading: '#f7fafc',
      text: '#aebfcd',
      line: '#163043',
    },
  },
};

/* ── Shape / density / font mappings ─────────────────────────────────────── */

const RADIUS: Record<DesignSystem['shape'], string> = {
  sharp: '0px',
  soft: '8px',
  rounded: '16px',
  pill: '24px',
};

const INPUT_RADIUS: Record<DesignSystem['shape'], string> = {
  sharp: '0px',
  soft: '6px',
  rounded: '10px',
  pill: '14px',
};

const BTN_RADIUS: Record<DesignSystem['buttonShape'], string> = {
  pill: '9999px',
  rounded: '12px',
  square: '4px',
};

const DENSITY: Record<
  DesignSystem['density'],
  { sectionY: string; gap: string }
> = {
  compact: { sectionY: '52px', gap: '18px' },
  normal: { sectionY: '72px', gap: '22px' },
  spacious: { sectionY: '104px', gap: '30px' },
};

/** Build a full CSS font stack (with tasteful fallbacks) for a family. */
function fontStack(name: string, serifHint: boolean): string {
  const fallback = serifHint
    ? 'Georgia, "Times New Roman", serif'
    : 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
  return `'${name}', ${fallback}`;
}

/** Rough serif detection so heading stacks fall back sensibly. */
function looksSerif(name: string): boolean {
  return /playfair|fraunces|lora|serif|dm serif/i.test(name);
}

function buildTokens(
  design: DesignSystem,
  primary: string,
  accent: string,
): DesignTokens {
  const neutrals = TONE_NEUTRALS[design.tone];
  return {
    colors: {
      primary: scaleFromHex(primary),
      accent: scaleFromHex(accent),
      neutral: neutrals.neutral,
      background: neutrals.background,
      text: neutrals.text,
      footer: neutrals.footer,
      semantic: {
        success: '#10b981',
        warning: '#f59e0b',
        error: '#ef4444',
        info: '#3b82f6',
      },
    },
    fonts: {
      heading: design.fonts.heading,
      body: design.fonts.body,
      headingStack: fontStack(
        design.fonts.heading,
        looksSerif(design.fonts.heading),
      ),
      bodyStack: fontStack(design.fonts.body, false),
      headingWeights: design.fonts.headingWeights,
      bodyWeights: design.fonts.bodyWeights,
    },
    radius: {
      card: RADIUS[design.shape],
      button: BTN_RADIUS[design.buttonShape],
      input: INPUT_RADIUS[design.shape],
      image: RADIUS[design.shape],
    },
    shadows: {
      sm: '0 1px 2px rgba(2,6,23,.06)',
      md: '0 4px 12px -2px rgba(2,6,23,.12)',
      lg: '0 10px 30px -12px rgba(2,6,23,.22)',
      xl: '0 20px 45px -18px rgba(2,6,23,.34)',
      glow: '0 0 28px rgba(37,99,235,.35)',
    },
    rhythm: DENSITY[design.density],
    maxWidth: `${design.maxWidth}px`,
  };
}

/* ── Component class presets ─────────────────────────────────────────────────
 * Reusable Tailwind utility strings referencing the config's token-mapped
 * classes (bg-primary-600, rounded-card, shadow-card, …). Building them once
 * here keeps every button/card/input identical across the whole site. */

function buildComponents(design: DesignSystem): ComponentPresets {
  const cardSurface: Record<DesignSystem['cardStyle'], string> = {
    elevated: 'bg-bg-elevated border border-neutral-200 shadow-card',
    bordered: 'bg-bg-elevated border-2 border-primary-500',
    flat: 'bg-bg-surface border border-transparent',
    soft: 'bg-bg-surface border border-neutral-200',
  };
  const card = `${cardSurface[design.cardStyle]} rounded-card p-6 overflow-hidden`;
  const btnBase =
    'inline-flex items-center justify-center gap-2 rounded-btn font-semibold ' +
    'px-6 py-3 transition-all duration-200 cursor-pointer no-underline';
  const headingCase = design.uppercaseHeadings
    ? ' uppercase tracking-wide'
    : '';
  return {
    container: 'mx-auto w-full max-w-content px-5',
    buttonPrimary: `${btnBase} bg-primary-600 text-text-inverse hover:bg-primary-700 hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0`,
    buttonSecondary: `${btnBase} bg-white text-primary-600 hover:bg-neutral-50`,
    buttonOutline: `${btnBase} bg-transparent border border-neutral-200 text-text-primary hover:border-primary-500 hover:text-primary-600`,
    card,
    cardInteractive: `${card} transition-transform duration-300 hover:-translate-y-1.5 hover:shadow-xl`,
    input:
      'w-full rounded-input border border-neutral-200 bg-bg-default px-4 py-3 ' +
      'text-text-primary outline-none transition focus:border-primary-500 focus:ring-4 focus:ring-primary-100',
    eyebrow: `inline-block text-sm font-semibold uppercase tracking-wide text-primary-600 mb-3`,
    sectionHeading: `font-heading font-bold text-text-primary text-3xl md:text-4xl leading-tight${headingCase}`,
    badge:
      'inline-flex items-center rounded-full bg-primary-100 text-primary-700 text-xs font-semibold px-2.5 py-1',
  };
}

/* ── Animation presets ───────────────────────────────────────────────────────
 * Registered in the Tailwind config's theme.extend.{keyframes,animation}; the
 * renderer applies them via `animate-*` classes and a tiny reveal script. */

export const ANIMATION_PRESETS: AnimationPreset[] = [
  {
    name: 'fade-in',
    keyframes: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
    value: 'fade-in .5s ease-out both',
  },
  {
    name: 'fade-in-up',
    keyframes: {
      '0%': { opacity: '0', transform: 'translateY(24px)' },
      '100%': { opacity: '1', transform: 'translateY(0)' },
    },
    value: 'fade-in-up .7s cubic-bezier(.22,.61,.36,1) both',
  },
  {
    name: 'scale-in',
    keyframes: {
      '0%': { opacity: '0', transform: 'scale(.92)' },
      '100%': { opacity: '1', transform: 'scale(1)' },
    },
    value: 'scale-in .5s cubic-bezier(.34,1.56,.64,1) both',
  },
  {
    name: 'float',
    keyframes: {
      '0%': { transform: 'translateY(0)' },
      '50%': { transform: 'translateY(-12px)' },
      '100%': { transform: 'translateY(0)' },
    },
    value: 'float 9s ease-in-out infinite',
  },
  {
    name: 'hero-pan',
    keyframes: {
      '0%': { 'background-position': '0% 50%' },
      '50%': { 'background-position': '100% 50%' },
      '100%': { 'background-position': '0% 50%' },
    },
    value: 'hero-pan 18s ease-in-out infinite',
  },
];

/**
 * Assemble the full WebsiteDesignDoc from the chosen DesignSystem, brand colours
 * and site meta. Pure and deterministic given its inputs.
 */
export function buildDesignDoc(
  design: DesignSystem,
  opts: {
    primary: string;
    accent: string;
    title: string;
    description: string;
    locale: string;
    dir: 'ltr' | 'rtl';
  },
): WebsiteDesignDoc {
  return {
    meta: {
      title: opts.title,
      description: opts.description,
      locale: opts.locale,
      dir: opts.dir,
    },
    tokens: buildTokens(design, opts.primary, opts.accent),
    variants: {
      tone: design.tone,
      heroLayout: design.heroLayout,
      headerStyle: design.headerStyle,
      cardStyle: design.cardStyle,
      shape: design.shape,
      buttonShape: design.buttonShape,
      density: design.density,
      uppercaseHeadings: design.uppercaseHeadings,
      alternateSections: design.alternateSections,
      imageryLevel: design.imageryLevel,
    },
    components: buildComponents(design),
    animations: ANIMATION_PRESETS,
    rationale: design.rationale,
  };
}

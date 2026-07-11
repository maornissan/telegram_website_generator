/** Section archetypes the structure agent can place on a page. */
export type SectionType =
  | 'hero'
  | 'about'
  | 'features'
  | 'services'
  | 'gallery'
  | 'portfolio'
  | 'testimonials'
  | 'pricing'
  | 'team'
  | 'stats'
  | 'faq'
  | 'cta'
  | 'contact'
  | 'menu'
  | 'blogList';

export interface SectionBlueprint {
  key: string;
  type: SectionType;
}

export interface PageBlueprint {
  key: string; // slug; 'index' for home
  navLabel: string;
  isHome: boolean;
  isLegal: boolean;
  sections: SectionBlueprint[];
}

export interface SiteStructure {
  pages: PageBlueprint[];
  /** Page keys in main-nav order (legal pages excluded). */
  navOrder: string[];
}

export interface ListItem {
  title: string;
  text: string;
}

export interface SectionContent {
  key: string;
  type: SectionType;
  heading: string;
  subheading?: string;
  body?: string;
  bullets?: string[];
  items?: ListItem[];
  cta?: { label: string; href: string };
}

export interface PageContent {
  key: string;
  title: string;
  navLabel: string;
  metaDescription: string;
  isHome: boolean;
  isLegal: boolean;
  sections: SectionContent[];
}

export interface SiteContent {
  siteName: string;
  tagline: string;
  contactEmail: string;
  footerAbout: string;
  pages: PageContent[];
}

/* ── Design system ─────────────────────────────────────────────────────────
 * The page/section *structure* is invented per site by the Structure agent.
 * The *visual* design is invented per site by the Design agent and captured
 * here. Every field is a small closed vocabulary so the stylesheet can map it
 * to concrete, always-tasteful CSS. One design applies to the whole site, so
 * the renderers carry these as body-level variant classes and the CSS responds
 * to them — no per-section markup branching required. */

/** Overall light/dark/tinted mood. Drives the neutral palette (bg/ink/etc.). */
export type DesignTone = 'light' | 'dark' | 'warm' | 'cool';

/** Hero treatment. All are CSS-only over the same markup; an image hero adds a
 *  parallax `.hero-media` layer behind a legibility overlay. */
export type HeroLayout = 'centered' | 'left' | 'split';

/** Header chrome. */
export type HeaderStyle = 'minimal' | 'solid' | 'bordered' | 'centered';

/** Card surface treatment for grid sections. */
export type CardStyle = 'elevated' | 'bordered' | 'flat' | 'soft';

/** Corner roundness scale applied to cards, inputs, images, buttons. */
export type ShapeStyle = 'sharp' | 'soft' | 'rounded' | 'pill';

/** Button silhouette. */
export type ButtonShape = 'pill' | 'rounded' | 'square';

/** Vertical rhythm / whitespace density. */
export type Density = 'compact' | 'normal' | 'spacious';

/** How image-heavy the site should feel. The Design agent uses this to decide
 *  which sections get imagery and how much (see ImagePlanEntry). */
export type ImageryLevel = 'minimal' | 'balanced' | 'rich';

/** A curated heading+body Google Font pairing. */
export interface FontPair {
  /** Heading family name as it appears in Google Fonts. */
  heading: string;
  /** Body family name as it appears in Google Fonts. */
  body: string;
  /** Weights to request for each family (used to build the @import URL). */
  headingWeights: number[];
  bodyWeights: number[];
}

/** The complete visual identity for one generated site. */
export interface DesignSystem {
  fonts: FontPair;
  tone: DesignTone;
  heroLayout: HeroLayout;
  headerStyle: HeaderStyle;
  cardStyle: CardStyle;
  shape: ShapeStyle;
  buttonShape: ButtonShape;
  density: Density;
  /** Uppercase + letterspace section/eyebrow headings for an editorial feel. */
  uppercaseHeadings: boolean;
  /** Alternate even sections with a soft background band. */
  alternateSections: boolean;
  /** Content max width in px (e.g. 1080–1320) — varies the page's proportions. */
  maxWidth: number;
  /** Overall image density the design calls for. */
  imageryLevel: ImageryLevel;
  /** Human-readable note describing the chosen aesthetic (for logs/QA). */
  rationale?: string;
}

/**
 * How a section consumes imagery — drives both how the Images agent fetches and
 * how the renderer lays the images out:
 *   • background — a single full-bleed image behind the section (hero).
 *   • inline     — one image set beside/above the section's prose (about).
 *   • collage    — a grid of several images (gallery).
 *   • perCard    — exactly one image per content card, each relevant to that
 *                  card (portfolio, team, menu, blogList). The Images agent sets
 *                  the count to the card count so a grid is never half-filled.
 */
export type ImageRole = 'background' | 'inline' | 'collage' | 'perCard';

/** One section's image allocation, decided by the Design agent. The Images
 *  agent fulfills exactly this — no user-supplied global budget involved.
 *  For `perCard` the count is provisional: the Images agent overrides it with
 *  the actual number of cards so every card in the grid gets an image. */
export interface ImagePlanEntry {
  sectionKey: string;
  type: SectionType;
  role: ImageRole;
  /** How many images this section should receive (>= 1). */
  count: number;
}

/** The whole site's image allocation: which sections get imagery and how much.
 *  `total` is the sum of the per-section counts (cached for logging). */
export interface ImagePlan {
  sections: ImagePlanEntry[];
  total: number;
}

export interface ImageRef {
  /** URL/path used inside the generated site. */
  src: string;
  alt: string;
  provider: string;
  author?: string;
  sourceUrl?: string;
}

export interface SiteImages {
  /** Image refs keyed by section key. */
  bySection: Record<string, ImageRef[]>;
  all: ImageRef[];
}

export interface LogoArtifact {
  /** Reference used in markup (e.g. assets/img/logo.svg or /logo.svg). */
  refUrl: string;
  /** File path relative to site root. */
  filePath: string;
  ext: string;
  generated: boolean;
}

/* ── Website design document ─────────────────────────────────────────────────
 * A richer, self-describing design artifact (in the spirit of a Nimbus-style
 * "website-design" JSON): a full token set + component presets + variant flags
 * that fully characterise how the site should look. The Design agent builds it
 * from the AI-chosen DesignSystem and brand colours; the Tailwind renderer
 * interprets it into an inline `tailwind.config` and utility-class markup, so
 * the visual output is entirely token-driven rather than hand-written CSS.
 *
 * Every value is concrete (hex / px / class string) so the doc is directly
 * renderable and could equally be serialised, inspected, or authored by the AI. */

/** A 50→900 tonal scale for one colour (Tailwind-shaped). */
export interface ColorScale {
  50: string;
  100: string;
  200: string;
  300: string;
  400: string;
  500: string;
  600: string;
  700: string;
  800: string;
  900: string;
}

/** The complete token palette the Tailwind config is built from. */
export interface DesignTokens {
  colors: {
    primary: ColorScale;
    accent: ColorScale;
    neutral: ColorScale;
    background: { default: string; surface: string; elevated: string };
    text: {
      primary: string;
      secondary: string;
      muted: string;
      inverse: string;
    };
    /** Footer surface + on-footer text colours. Kept explicit (not derived from
     *  the neutral scale) because that scale inverts for dark tones — the footer
     *  is always a deep surface with light text, so its contrast can't rely on
     *  neutral-900 meaning "dark". */
    footer: { bg: string; heading: string; text: string; line: string };
    semantic: { success: string; warning: string; error: string; info: string };
  };
  fonts: {
    heading: string;
    body: string;
    /** Full CSS font stacks (with fallbacks) for the config. */
    headingStack: string;
    bodyStack: string;
    headingWeights: number[];
    bodyWeights: number[];
  };
  /** Named corner radii in CSS length units, keyed by usage. */
  radius: { card: string; button: string; input: string; image: string };
  shadows: { sm: string; md: string; lg: string; xl: string; glow: string };
  /** Vertical section padding + grid gap (CSS length units) from density. */
  rhythm: { sectionY: string; gap: string };
  /** Content max width in CSS length units (e.g. "1200px"). */
  maxWidth: string;
}

/** Precomputed Tailwind utility-class strings for reusable pieces, so the
 *  renderer stays declarative and every instance stays consistent. */
export interface ComponentPresets {
  container: string;
  buttonPrimary: string;
  buttonSecondary: string;
  buttonOutline: string;
  card: string;
  cardInteractive: string;
  input: string;
  eyebrow: string;
  sectionHeading: string;
  badge: string;
}

/** Variant flags carried from the DesignSystem — drive layout branching. */
export interface DesignDocVariants {
  tone: DesignTone;
  heroLayout: HeroLayout;
  headerStyle: HeaderStyle;
  cardStyle: CardStyle;
  shape: ShapeStyle;
  buttonShape: ButtonShape;
  density: Density;
  uppercaseHeadings: boolean;
  alternateSections: boolean;
  imageryLevel: ImageryLevel;
}

/** One named CSS keyframe animation the config registers and markup can use. */
export interface AnimationPreset {
  /** Utility name, e.g. "fade-in-up" → `animate-fade-in-up`. */
  name: string;
  /** Keyframe frames, as a CSS-in-JS object (Tailwind keyframes shape). */
  keyframes: Record<string, Record<string, string>>;
  /** Shorthand animation value, e.g. "fadeInUp .6s ease-out both". */
  value: string;
}

export interface WebsiteDesignDoc {
  meta: {
    title: string;
    description: string;
    locale: string;
    dir: 'ltr' | 'rtl';
  };
  tokens: DesignTokens;
  variants: DesignDocVariants;
  components: ComponentPresets;
  animations: AnimationPreset[];
  /** Human-readable note describing the chosen aesthetic (for logs/QA). */
  rationale?: string;
}

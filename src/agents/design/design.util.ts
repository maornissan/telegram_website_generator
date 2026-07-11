import type {
  ButtonShape,
  CardStyle,
  Density,
  DesignSystem,
  DesignTone,
  FontPair,
  HeaderStyle,
  HeroLayout,
  ImagePlan,
  ImagePlanEntry,
  ImageRole,
  ImageryLevel,
  SectionType,
  ShapeStyle,
  SiteStructure,
} from '../models';

/**
 * Curated palette of design ingredients. Every value here is known to look good
 * on its own; the Design agent mixes them per site so that two sites — even of
 * the same type — end up visually distinct while each staying coherent and
 * modern. The LLM path picks from the *same* vocabularies (so its output is
 * always renderable); the offline path picks deterministically from a seed.
 */

/** Hand-picked Google Font pairings (heading / body). */
export const FONT_PAIRS: FontPair[] = [
  {
    heading: 'Space Grotesk',
    body: 'Inter',
    headingWeights: [500, 700],
    bodyWeights: [400, 600],
  },
  {
    heading: 'Playfair Display',
    body: 'Source Sans 3',
    headingWeights: [600, 800],
    bodyWeights: [400, 600],
  },
  {
    heading: 'Poppins',
    body: 'Work Sans',
    headingWeights: [600, 700],
    bodyWeights: [400, 500],
  },
  {
    heading: 'Sora',
    body: 'Inter',
    headingWeights: [600, 700],
    bodyWeights: [400, 500],
  },
  {
    heading: 'Fraunces',
    body: 'Nunito Sans',
    headingWeights: [500, 700],
    bodyWeights: [400, 600],
  },
  {
    heading: 'DM Serif Display',
    body: 'DM Sans',
    headingWeights: [400],
    bodyWeights: [400, 500],
  },
  {
    heading: 'Manrope',
    body: 'Manrope',
    headingWeights: [600, 800],
    bodyWeights: [400, 500],
  },
  {
    heading: 'Archivo',
    body: 'Archivo',
    headingWeights: [600, 800],
    bodyWeights: [400, 500],
  },
  {
    heading: 'Lora',
    body: 'Inter',
    headingWeights: [500, 700],
    bodyWeights: [400, 500],
  },
  {
    heading: 'Outfit',
    body: 'Plus Jakarta Sans',
    headingWeights: [600, 700],
    bodyWeights: [400, 500],
  },
];

export const TONES: DesignTone[] = ['light', 'dark', 'warm', 'cool'];
export const HERO_LAYOUTS: HeroLayout[] = ['centered', 'left', 'split'];
export const HEADER_STYLES: HeaderStyle[] = [
  'minimal',
  'solid',
  'bordered',
  'centered',
];
export const CARD_STYLES: CardStyle[] = [
  'elevated',
  'bordered',
  'flat',
  'soft',
];
export const SHAPES: ShapeStyle[] = ['sharp', 'soft', 'rounded', 'pill'];
export const BUTTON_SHAPES: ButtonShape[] = ['pill', 'rounded', 'square'];
export const DENSITIES: Density[] = ['compact', 'normal', 'spacious'];
export const IMAGERY_LEVELS: ImageryLevel[] = ['minimal', 'balanced', 'rich'];

/** Deterministic 32-bit string hash (FNV-1a) — turns a job's identity into a
 *  stable seed so the offline design is reproducible yet subject-dependent. */
export function hashSeed(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Tiny seeded PRNG (mulberry32) — same seed ⇒ same sequence. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T>(rng: () => number, arr: readonly T[]): T =>
  arr[Math.floor(rng() * arr.length)];

/**
 * Deterministically assemble a coherent design from a seed. Used as the offline
 * fallback and as the base the LLM refines, so the result is always complete
 * and renderable even when individual LLM fields are missing or invalid.
 */
export function designFromSeed(seed: number): DesignSystem {
  const rng = mulberry32(seed);
  const shape = pick(rng, SHAPES);
  return {
    fonts: pick(rng, FONT_PAIRS),
    tone: pick(rng, TONES),
    heroLayout: pick(rng, HERO_LAYOUTS),
    headerStyle: pick(rng, HEADER_STYLES),
    cardStyle: pick(rng, CARD_STYLES),
    shape,
    // Pill buttons pair naturally with rounder shapes; keep them in step but
    // still let the seed vary it.
    buttonShape: pick(rng, BUTTON_SHAPES),
    density: pick(rng, DENSITIES),
    uppercaseHeadings: rng() < 0.4,
    alternateSections: rng() < 0.7,
    maxWidth: 1080 + Math.floor(rng() * 5) * 60, // 1080–1320 in 60px steps
    // Bias toward image-rich sites: a bare-bones "minimal" site reads as empty,
    // so the offline default leans balanced/rich and never lands on minimal.
    imageryLevel: pick(rng, ['balanced', 'rich', 'rich'] as const),
    rationale: 'Seeded deterministic design',
  };
}

/** Coerce an arbitrary value to a member of `allowed`, else `fallback`. */
function oneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T,
): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

/** Map a (possibly partial / invalid) LLM design draft onto a complete, valid
 *  DesignSystem, using the seeded base to fill every gap. */
export function sanitizeDesign(
  draft: Partial<DesignSystem> & { fontPairName?: string },
  base: DesignSystem,
): DesignSystem {
  // Font: accept a pairing chosen by heading-family name, else keep the base.
  let fonts = base.fonts;
  const wantedHeading = (draft.fonts?.heading || draft.fontPairName || '')
    .toString()
    .toLowerCase()
    .trim();
  if (wantedHeading) {
    const match = FONT_PAIRS.find(
      (f) => f.heading.toLowerCase() === wantedHeading,
    );
    if (match) fonts = match;
  }

  const maxWidth =
    typeof draft.maxWidth === 'number' &&
    draft.maxWidth >= 1000 &&
    draft.maxWidth <= 1400
      ? Math.round(draft.maxWidth)
      : base.maxWidth;

  return {
    fonts,
    tone: oneOf(draft.tone, TONES, base.tone),
    heroLayout: oneOf(draft.heroLayout, HERO_LAYOUTS, base.heroLayout),
    headerStyle: oneOf(draft.headerStyle, HEADER_STYLES, base.headerStyle),
    cardStyle: oneOf(draft.cardStyle, CARD_STYLES, base.cardStyle),
    shape: oneOf(draft.shape, SHAPES, base.shape),
    buttonShape: oneOf(draft.buttonShape, BUTTON_SHAPES, base.buttonShape),
    density: oneOf(draft.density, DENSITIES, base.density),
    uppercaseHeadings:
      typeof draft.uppercaseHeadings === 'boolean'
        ? draft.uppercaseHeadings
        : base.uppercaseHeadings,
    alternateSections:
      typeof draft.alternateSections === 'boolean'
        ? draft.alternateSections
        : base.alternateSections,
    imageryLevel: oneOf(draft.imageryLevel, IMAGERY_LEVELS, base.imageryLevel),
    maxWidth,
    rationale:
      typeof draft.rationale === 'string' && draft.rationale.trim()
        ? draft.rationale.trim().slice(0, 240)
        : base.rationale,
  };
}

/* ── Image planning ─────────────────────────────────────────────────────────
 * The design — not the user — decides which sections carry imagery and how it
 * is laid out. The key rule for a polished result: a section's imagery must be
 * *uniform* — a hero has one backdrop, a gallery is a full collage, and a
 * "per-card" grid gives **every** card its own relevant image (never some cards
 * with a photo and some without, which looks broken).
 *
 * Each image-bearing section type therefore declares a layout `role`:
 *   • background — hero backdrop (always 1).
 *   • inline     — one supporting image alongside prose (about).
 *   • collage    — a grid of N images, scaled by imagery level (gallery).
 *   • perCard    — one image per content card. The count here is provisional;
 *                  the Images agent overrides it with the real card count so the
 *                  grid is always fully and evenly populated.
 *
 * Sections NOT listed are intentionally image-free. In particular features /
 * services / pricing / testimonials are "concept" card grids: per-card stock
 * photos there look generic and mismatched, so the renderer gives those cards a
 * tasteful icon treatment instead of a photo. This is what keeps every card
 * grid looking deliberate and aligned. */
interface SectionImagery {
  role: ImageRole;
  /** Baseline image count for collage roles before the level factor is applied.
   *  Ignored for background/inline (always 1) and perCard (set from card count). */
  collageCapacity?: number;
}

const SECTION_IMAGERY: Partial<Record<SectionType, SectionImagery>> = {
  hero: { role: 'background' },
  about: { role: 'inline' },
  gallery: { role: 'collage', collageCapacity: 8 },
  portfolio: { role: 'perCard' },
  team: { role: 'perCard' },
  menu: { role: 'perCard' },
  blogList: { role: 'perCard' },
};

/** Fraction of a collage section's capacity to fill, per imagery level. */
const LEVEL_FACTOR: Record<ImageryLevel, number> = {
  minimal: 0.34,
  balanced: 0.6,
  rich: 1,
};

/**
 * Whether a per-card section keeps its imagery at the given level. Per-card
 * images are all-or-nothing for a section, so we gate the whole section on the
 * imagery level rather than thinning images out card by card:
 *   • rich     — every per-card section is illustrated.
 *   • balanced — the inherently visual ones (portfolio, gallery-like) are.
 *   • minimal  — only the structural essentials (hero) carry imagery.
 */
const PER_CARD_MIN_LEVEL: Record<SectionType, ImageryLevel> = {
  portfolio: 'balanced',
  menu: 'balanced',
  // Portraits and article covers are inherently visual; illustrate them from
  // balanced upward too so card grids aren't left bare on most sites.
  team: 'balanced',
  blogList: 'balanced',
} as Record<SectionType, ImageryLevel>;

const LEVEL_RANK: Record<ImageryLevel, number> = {
  minimal: 0,
  balanced: 1,
  rich: 2,
};

/**
 * Build the per-section image plan from the site structure and the chosen
 * imagery level. Walks pages in document order (home first) so coverage favors
 * the pages a visitor actually sees. The count emerges from where images belong
 * × how rich the design wants to feel — and, crucially, each entry carries the
 * layout `role` the renderer needs to keep a section's imagery uniform.
 */
export function planImages(
  structure: SiteStructure,
  level: ImageryLevel,
): ImagePlan {
  const factor = LEVEL_FACTOR[level];
  const sections: ImagePlanEntry[] = [];

  for (const page of structure.pages) {
    if (page.isLegal) continue;
    for (const s of page.sections) {
      const imagery = SECTION_IMAGERY[s.type];
      if (!imagery) continue; // image-free section

      let count: number;
      if (imagery.role === 'collage') {
        count = Math.max(
          3,
          Math.round((imagery.collageCapacity ?? 6) * factor),
        );
      } else if (imagery.role === 'perCard') {
        // Gate the whole section on the imagery level; the Images agent sets
        // the actual count from the card count so the grid is never ragged.
        const min = PER_CARD_MIN_LEVEL[s.type] ?? 'rich';
        if (LEVEL_RANK[level] < LEVEL_RANK[min]) continue;
        count = 1; // provisional — overridden once card count is known
      } else {
        count = 1; // background / inline
      }

      sections.push({
        sectionKey: s.key,
        type: s.type,
        role: imagery.role,
        count,
      });
    }
  }

  const total = sections.reduce((n, e) => n + e.count, 0);
  return { sections, total };
}

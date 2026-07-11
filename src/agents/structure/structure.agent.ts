import { Injectable } from '@nestjs/common';
import { AgentKey } from '../../common/enums/generation.enums';
import { WebsiteType } from '../../common/enums/website-type.enum';
import { extractJson } from '../../llm/json.util';
import { LlmService } from '../../llm/llm.service';
import { slugify } from '../../common/utils/slugify';
import type { Agent, GenerationContext, StepReporter } from '../agent.types';
import type {
  PageBlueprint,
  SectionBlueprint,
  SectionType,
  SiteStructure,
} from '../models';

/** Every section archetype the renderer knows how to draw, used as the
 *  vocabulary the structure may place. Imagery for these is decided later by
 *  the Design agent (see planImages), not here. */
const ALL_SECTION_TYPES: SectionType[] = [
  'hero',
  'about',
  'features',
  'services',
  'gallery',
  'portfolio',
  'testimonials',
  'pricing',
  'team',
  'stats',
  'faq',
  'cta',
  'contact',
  'menu',
  'blogList',
];

/** Home-page section recipe per website type. */
const HOME_SECTIONS: Record<WebsiteType, SectionType[]> = {
  [WebsiteType.COMPANY]: [
    'hero',
    'about',
    'services',
    'stats',
    'testimonials',
    'cta',
    'contact',
  ],
  [WebsiteType.FREELANCER]: [
    'hero',
    'services',
    'portfolio',
    'testimonials',
    'cta',
    'contact',
  ],
  [WebsiteType.PORTFOLIO]: ['hero', 'portfolio', 'about', 'contact'],
  [WebsiteType.ECOMMERCE]: [
    'hero',
    'features',
    'gallery',
    'testimonials',
    'cta',
    'contact',
  ],
  [WebsiteType.BLOG]: ['hero', 'blogList', 'about', 'cta'],
  [WebsiteType.LANDING]: [
    'hero',
    'features',
    'stats',
    'testimonials',
    'pricing',
    'cta',
  ],
  [WebsiteType.RESTAURANT]: [
    'hero',
    'about',
    'menu',
    'gallery',
    'testimonials',
    'contact',
  ],
  [WebsiteType.NONPROFIT]: [
    'hero',
    'about',
    'stats',
    'services',
    'cta',
    'contact',
  ],
  [WebsiteType.EVENT]: [
    'hero',
    'about',
    'features',
    'team',
    'pricing',
    'cta',
    'contact',
  ],
  [WebsiteType.PERSONAL]: ['hero', 'about', 'portfolio', 'contact'],
};

interface SecondaryTemplate {
  key: string;
  navLabel: string;
  sections: SectionType[];
}

/**
 * Pool of distinct secondary pages per type, in priority order. Each entry is a
 * real, differently-named page — the picker only ever takes a prefix of this
 * list, so requesting more pages than the pool holds simply yields every
 * distinct page (never invented duplicates like "Features 2"). "contact" is
 * always last in every pool so it survives as the final nav item.
 */
const SECONDARY_PAGES: Record<WebsiteType, SecondaryTemplate[]> = {
  [WebsiteType.COMPANY]: [
    {
      key: 'about',
      navLabel: 'About',
      sections: ['hero', 'about', 'stats', 'team'],
    },
    {
      key: 'services',
      navLabel: 'Services',
      sections: ['hero', 'services', 'features', 'cta'],
    },
    {
      key: 'solutions',
      navLabel: 'Solutions',
      sections: ['hero', 'features', 'services', 'stats', 'cta'],
    },
    {
      key: 'work',
      navLabel: 'Case Studies',
      sections: ['hero', 'portfolio', 'stats', 'testimonials'],
    },
    {
      key: 'pricing',
      navLabel: 'Pricing',
      sections: ['hero', 'pricing', 'features', 'faq'],
    },
    {
      key: 'team',
      navLabel: 'Team',
      sections: ['hero', 'team', 'stats', 'cta'],
    },
    {
      key: 'careers',
      navLabel: 'Careers',
      sections: ['hero', 'features', 'team', 'cta'],
    },
    {
      key: 'blog',
      navLabel: 'Blog',
      sections: ['hero', 'blogList', 'cta'],
    },
    {
      key: 'faq',
      navLabel: 'FAQ',
      sections: ['hero', 'faq', 'cta'],
    },
    {
      key: 'contact',
      navLabel: 'Contact',
      sections: ['hero', 'contact', 'faq'],
    },
  ],
  [WebsiteType.FREELANCER]: [
    {
      key: 'about',
      navLabel: 'About',
      sections: ['hero', 'about', 'stats', 'testimonials'],
    },
    {
      key: 'services',
      navLabel: 'Services',
      sections: ['hero', 'services', 'features', 'cta'],
    },
    {
      key: 'portfolio',
      navLabel: 'Portfolio',
      sections: ['hero', 'portfolio', 'testimonials'],
    },
    {
      key: 'process',
      navLabel: 'Process',
      sections: ['hero', 'features', 'faq', 'cta'],
    },
    {
      key: 'pricing',
      navLabel: 'Pricing',
      sections: ['hero', 'pricing', 'faq'],
    },
    {
      key: 'contact',
      navLabel: 'Contact',
      sections: ['hero', 'contact', 'faq'],
    },
  ],
  [WebsiteType.PORTFOLIO]: [
    {
      key: 'work',
      navLabel: 'Work',
      sections: ['hero', 'portfolio', 'gallery'],
    },
    {
      key: 'about',
      navLabel: 'About',
      sections: ['hero', 'about', 'stats', 'team'],
    },
    {
      key: 'services',
      navLabel: 'Services',
      sections: ['hero', 'services', 'features', 'cta'],
    },
    {
      key: 'resume',
      navLabel: 'Resume',
      sections: ['hero', 'stats', 'features', 'cta'],
    },
    {
      key: 'contact',
      navLabel: 'Contact',
      sections: ['hero', 'contact'],
    },
  ],
  [WebsiteType.ECOMMERCE]: [
    {
      key: 'shop',
      navLabel: 'Shop',
      sections: ['hero', 'gallery', 'features', 'cta'],
    },
    {
      key: 'collections',
      navLabel: 'Collections',
      sections: ['hero', 'gallery', 'features'],
    },
    {
      key: 'about',
      navLabel: 'About',
      sections: ['hero', 'about', 'stats', 'testimonials'],
    },
    {
      key: 'shipping',
      navLabel: 'Shipping',
      sections: ['hero', 'features', 'faq'],
    },
    {
      key: 'faq',
      navLabel: 'FAQ',
      sections: ['hero', 'faq', 'cta'],
    },
    {
      key: 'contact',
      navLabel: 'Contact',
      sections: ['hero', 'contact', 'faq'],
    },
  ],
  [WebsiteType.BLOG]: [
    {
      key: 'articles',
      navLabel: 'Articles',
      sections: ['hero', 'blogList', 'cta'],
    },
    {
      key: 'topics',
      navLabel: 'Topics',
      sections: ['hero', 'features', 'blogList'],
    },
    {
      key: 'about',
      navLabel: 'About',
      sections: ['hero', 'about', 'stats'],
    },
    {
      key: 'newsletter',
      navLabel: 'Newsletter',
      sections: ['hero', 'cta', 'faq'],
    },
    {
      key: 'contact',
      navLabel: 'Contact',
      sections: ['hero', 'contact'],
    },
  ],
  [WebsiteType.LANDING]: [
    {
      key: 'features',
      navLabel: 'Features',
      sections: ['hero', 'features', 'stats', 'cta'],
    },
    {
      key: 'how-it-works',
      navLabel: 'How It Works',
      sections: ['hero', 'features', 'faq', 'cta'],
    },
    {
      key: 'pricing',
      navLabel: 'Pricing',
      sections: ['hero', 'pricing', 'features', 'faq'],
    },
    {
      key: 'reviews',
      navLabel: 'Reviews',
      sections: ['hero', 'testimonials', 'stats', 'cta'],
    },
    {
      key: 'faq',
      navLabel: 'FAQ',
      sections: ['hero', 'faq', 'cta'],
    },
    {
      key: 'contact',
      navLabel: 'Contact',
      sections: ['hero', 'contact'],
    },
  ],
  [WebsiteType.RESTAURANT]: [
    {
      key: 'menu',
      navLabel: 'Menu',
      sections: ['hero', 'menu', 'gallery'],
    },
    {
      key: 'about',
      navLabel: 'About',
      sections: ['hero', 'about', 'gallery', 'team'],
    },
    {
      key: 'gallery',
      navLabel: 'Gallery',
      sections: ['hero', 'gallery', 'testimonials'],
    },
    {
      key: 'reservations',
      navLabel: 'Reservations',
      sections: ['hero', 'features', 'contact', 'faq'],
    },
    {
      key: 'events',
      navLabel: 'Events',
      sections: ['hero', 'features', 'gallery', 'cta'],
    },
    {
      key: 'contact',
      navLabel: 'Contact',
      sections: ['hero', 'contact'],
    },
  ],
  [WebsiteType.NONPROFIT]: [
    {
      key: 'mission',
      navLabel: 'Mission',
      sections: ['hero', 'about', 'stats', 'team'],
    },
    {
      key: 'programs',
      navLabel: 'Programs',
      sections: ['hero', 'services', 'features', 'cta'],
    },
    {
      key: 'impact',
      navLabel: 'Impact',
      sections: ['hero', 'stats', 'testimonials', 'gallery'],
    },
    {
      key: 'get-involved',
      navLabel: 'Get Involved',
      sections: ['hero', 'features', 'cta', 'faq'],
    },
    {
      key: 'donate',
      navLabel: 'Donate',
      sections: ['hero', 'cta', 'stats', 'faq'],
    },
    {
      key: 'contact',
      navLabel: 'Contact',
      sections: ['hero', 'contact'],
    },
  ],
  [WebsiteType.EVENT]: [
    {
      key: 'schedule',
      navLabel: 'Schedule',
      sections: ['hero', 'features', 'cta'],
    },
    {
      key: 'speakers',
      navLabel: 'Speakers',
      sections: ['hero', 'team', 'testimonials'],
    },
    {
      key: 'venue',
      navLabel: 'Venue',
      sections: ['hero', 'about', 'gallery', 'faq'],
    },
    {
      key: 'tickets',
      navLabel: 'Tickets',
      sections: ['hero', 'pricing', 'features', 'faq'],
    },
    {
      key: 'sponsors',
      navLabel: 'Sponsors',
      sections: ['hero', 'features', 'cta'],
    },
    {
      key: 'contact',
      navLabel: 'Contact',
      sections: ['hero', 'contact'],
    },
  ],
  [WebsiteType.PERSONAL]: [
    {
      key: 'about',
      navLabel: 'About',
      sections: ['hero', 'about', 'stats'],
    },
    {
      key: 'work',
      navLabel: 'Work',
      sections: ['hero', 'portfolio', 'testimonials'],
    },
    {
      key: 'resume',
      navLabel: 'Resume',
      sections: ['hero', 'stats', 'features', 'cta'],
    },
    {
      key: 'blog',
      navLabel: 'Blog',
      sections: ['hero', 'blogList', 'cta'],
    },
    {
      key: 'contact',
      navLabel: 'Contact',
      sections: ['hero', 'contact'],
    },
  ],
};

/**
 * What each section archetype is for. Handed to the LLM so it places sections
 * by purpose — choosing the ones that fit THIS business — rather than copying a
 * fixed recipe. Keeping the vocabulary self-describing is what lets the model
 * design genuinely different structures per subject.
 */
const SECTION_PURPOSE: Record<SectionType, string> = {
  hero: 'bold opening banner with a headline and primary call to action',
  about: 'story / background / who they are and what they stand for',
  features: 'highlighted capabilities or selling points, in a grid',
  services: 'concrete offerings or what they do for customers',
  gallery: 'visual showcase of images',
  portfolio: 'past projects or work samples',
  testimonials: 'customer quotes and social proof',
  pricing: 'plans, packages, or tiers with prices',
  team: 'the people behind the business, with photos',
  stats: 'key numbers and achievements (clients served, years, etc.)',
  faq: 'frequently asked questions and answers',
  cta: 'focused conversion prompt (sign up, book, get a quote)',
  contact: 'contact details, form, or location',
  menu: 'food / drink menu items with descriptions (restaurants)',
  blogList: 'list of articles or posts',
};

/** Every section archetype the renderer knows how to draw. The LLM may only
 *  place sections from this set — anything else is dropped during sanitation. */
const RENDERABLE_SECTIONS = ALL_SECTION_TYPES;
const RENDERABLE_SET = new Set<SectionType>(RENDERABLE_SECTIONS);

/** Shape the LLM returns: a free-form information architecture. */
interface LlmPage {
  key?: string;
  navLabel?: string;
  isHome?: boolean;
  sections?: string[];
}
interface LlmStructure {
  pages?: LlmPage[];
}

/**
 * Agent C — designs the website's information architecture. When a real LLM is
 * configured it asks the model to invent the whole page/section structure from
 * scratch (page set, nav labels, per-page section flow), tailored to the
 * specific subject and brief rather than a fixed per-type recipe. The result is
 * sanitized against the renderable section vocabulary so the rest of the
 * pipeline always receives a valid blueprint. If no LLM is available, or the
 * call fails, it falls back to the deterministic per-type recipes. The privacy
 * and terms pages are always appended and excluded from the page count.
 */
@Injectable()
export class StructureAgent implements Agent {
  readonly key = AgentKey.STRUCTURE;
  readonly title = 'Structure';

  constructor(private readonly llm: LlmService) {}

  async run(ctx: GenerationContext, report: StepReporter): Promise<void> {
    const { websiteType, pageCount } = ctx.settings;

    let pages: PageBlueprint[] | null = null;

    if (this.llm.isReal) {
      try {
        pages = await this.designWithLlm(ctx);
        ctx.usedRealProviders = true;
        report.progress(
          `LLM designed a bespoke ${pages.length}-page structure`,
        );
      } catch (err) {
        report.warn(
          `LLM structure failed (${(err as Error).message}); used recipe`,
        );
      }
    }

    if (!pages) {
      pages = this.designFromRecipe(websiteType, pageCount);
    }

    // Guarantee a contact path exists somewhere.
    const hasContact = pages.some((p) =>
      p.sections.some((s) => s.type === 'contact'),
    );
    if (!hasContact) {
      pages[0].sections.push(this.section(pages[0].key, 'contact'));
    }

    const navOrder = pages.map((p) => p.key);

    // Always-included legal pages (not counted in pageCount, not in main nav).
    pages.push(this.buildPage('privacy', 'Privacy Policy', false, [], true));
    pages.push(this.buildPage('terms', 'Terms of Use', false, [], true));

    const structure: SiteStructure = { pages, navOrder };
    ctx.structure = structure;

    report.progress(
      `Blueprint ready: ${navOrder.length} page(s) + legal, ${this.countSections(structure)} sections`,
      {
        pages: navOrder.length,
        legalPages: 2,
        sections: this.countSections(structure),
        type: websiteType,
      },
    );
  }

  /** Ask the LLM to invent the full site structure, then sanitize it. */
  private async designWithLlm(
    ctx: GenerationContext,
  ): Promise<PageBlueprint[]> {
    const raw = await this.llm.complete(
      [{ role: 'user', content: this.buildPrompt(ctx) }],
      {
        system:
          'You are a senior information architect and web designer. Design ' +
          'the page and section structure of a website tailored to the ' +
          'specific business — not a generic template. Respond with a single ' +
          'valid JSON object only — no markdown, no commentary.',
        maxTokens: 8000,
        json: true,
      },
    );
    const draft = extractJson<LlmStructure>(raw);
    const pages = this.sanitize(draft, ctx.settings.pageCount);
    if (!pages.length) throw new Error('no usable pages in LLM structure');
    return pages;
  }

  private buildPrompt(ctx: GenerationContext): string {
    const { settings, brandName } = ctx;
    const vocabulary = RENDERABLE_SECTIONS.map(
      (t) => `  - ${t}: ${SECTION_PURPOSE[t]}`,
    ).join('\n');

    return [
      `Design the information architecture for a website. Tailor it to THIS`,
      `specific business — its structure should look noticeably different from a`,
      `generic site of the same type.`,
      '',
      `Brand name: ${brandName}`,
      `Website type: ${settings.websiteType}`,
      `Subject: ${settings.subject}`,
      `Brief: ${settings.brief || '(none provided)'}`,
      `Target page count (excluding legal pages): ${settings.pageCount}`,
      '',
      'First, think about what makes this business distinct: what it offers, who',
      'it serves, what a visitor most needs to see, and what would convince them.',
      'Then choose the page set, navigation labels, and the ordered section flow',
      'of each page to match. Two different businesses of the same website type',
      'should end up with meaningfully different structures — vary the pages you',
      'choose, their order, and the sections on each, based on the subject and',
      'brief. Do not default to a fixed template.',
      '',
      'Available section types (choose the ones that fit; you need not use all,',
      'and may repeat a type across different pages where it makes sense):',
      vocabulary,
      '',
      'Rules:',
      `- Produce exactly ${settings.pageCount} page(s). The first page is the home`,
      '  page (isHome: true): give it a rich, multi-section flow that opens with a',
      '  "hero" section.',
      '- Each section MUST be one of the exact type strings listed above.',
      '- Give each page 3–7 sections that tell a coherent story for that page.',
      '- Every nav label must be distinct, meaningful, and specific to this',
      '  business (e.g. "Our Process", "Case Studies") — never duplicated or',
      '  numbered like "Features 2".',
      '- Ensure visitors can make contact (a "contact" section on some page).',
      '',
      'Return ONLY a JSON object with this shape (keys: a short slug; navLabel: the',
      'nav text; isHome: boolean; sections: array of section-type strings):',
      '{ "pages": [ { "key": string, "navLabel": string, "isHome": boolean,',
      '  "sections": [string, ...] }, ... ] }',
    ].join('\n');
  }

  /**
   * Turn a free-form LLM draft into a valid, de-duplicated page list. Invalid
   * section types are dropped; pages with no renderable sections are skipped;
   * the first page is forced to be the home page; keys/labels are made unique.
   */
  private sanitize(draft: LlmStructure, pageCount: number): PageBlueprint[] {
    const rawPages = Array.isArray(draft.pages) ? draft.pages : [];
    const pages: PageBlueprint[] = [];
    const usedKeys = new Set<string>();
    const usedLabels = new Set<string>();

    for (const rp of rawPages) {
      const isHome = pages.length === 0;
      const sectionTypes = (Array.isArray(rp.sections) ? rp.sections : [])
        .map((s) => String(s).trim() as SectionType)
        .filter((s) => RENDERABLE_SET.has(s));
      if (!isHome && sectionTypes.length === 0) continue;

      // Home always leads with a hero.
      if (isHome && sectionTypes[0] !== 'hero') sectionTypes.unshift('hero');
      if (isHome && sectionTypes.length === 0) sectionTypes.push('hero');

      const navLabel = this.uniqueLabel(
        (rp.navLabel || '').trim() || (isHome ? 'Home' : 'Page'),
        usedLabels,
      );
      const baseKey = isHome ? 'index' : slugify(rp.key || navLabel, 'page');
      const key = this.uniqueKey(baseKey, usedKeys);

      pages.push(this.buildPage(key, navLabel, isHome, sectionTypes));
      if (pages.length >= pageCount) break;
    }

    return pages;
  }

  private uniqueKey(base: string, used: Set<string>): string {
    let key = base || 'page';
    let n = 2;
    while (used.has(key)) key = `${base}-${n++}`;
    used.add(key);
    return key;
  }

  private uniqueLabel(base: string, used: Set<string>): string {
    let label = base;
    let n = 2;
    while (used.has(label.toLowerCase())) label = `${base} (${n++})`;
    used.add(label.toLowerCase());
    return label;
  }

  /** Deterministic per-type recipe — the offline / fallback path. */
  private designFromRecipe(
    websiteType: WebsiteType,
    pageCount: number,
  ): PageBlueprint[] {
    const pages: PageBlueprint[] = [];
    pages.push(
      this.buildPage('index', 'Home', true, HOME_SECTIONS[websiteType]),
    );

    const pool = SECONDARY_PAGES[websiteType];
    const wanted = Math.max(0, pageCount - 1);
    const chosen = this.pickSecondary(pool, wanted);
    for (const tpl of chosen) {
      pages.push(this.buildPage(tpl.key, tpl.navLabel, false, tpl.sections));
    }
    return pages;
  }

  /**
   * Choose up to `wanted` distinct secondary pages from the pool. We never
   * invent numbered duplicates ("Features 2", "Pricing 3") — if the caller asks
   * for more pages than the pool offers, they get every distinct page, capped
   * at the pool size. The "contact" page is always kept as the final entry so
   * the navigation ends on a clear call to reach out.
   */
  private pickSecondary(
    pool: SecondaryTemplate[],
    wanted: number,
  ): SecondaryTemplate[] {
    if (wanted <= 0) return [];

    const contact = pool.find((p) => p.key === 'contact');
    const nonContact = pool.filter((p) => p.key !== 'contact');

    // Reserve the last slot for contact whenever it exists in the pool.
    const reserveContact = Boolean(contact);
    const nonContactWanted = reserveContact ? wanted - 1 : wanted;

    const chosen = nonContact.slice(0, Math.max(0, nonContactWanted));
    if (reserveContact && chosen.length < wanted) {
      chosen.push(contact!);
    }
    return chosen;
  }

  private buildPage(
    key: string,
    navLabel: string,
    isHome: boolean,
    sectionTypes: SectionType[],
    isLegal = false,
  ): PageBlueprint {
    return {
      key: slugify(key, key),
      navLabel,
      isHome,
      isLegal,
      sections: sectionTypes.map((t) => this.section(key, t)),
    };
  }

  private section(pageKey: string, type: SectionType): SectionBlueprint {
    return {
      key: `${pageKey}__${type}`,
      type,
    };
  }

  private countSections(structure: SiteStructure): number {
    return structure.pages.reduce((n, p) => n + p.sections.length, 0);
  }
}

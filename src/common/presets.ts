import { WebsiteType } from './enums/website-type.enum';

/**
 * A ready-made starting point the user can pick instead of filling in the
 * subject and brief by hand. A preset supplies everything the pipeline needs to
 * be *immediately* creatable — subject, a full described brief, website type,
 * page count and a fitting colour palette — so the only thing left for the user
 * to personalise is the brand name. Country/language are left untouched when the
 * user already chose one, otherwise defaulted by the caller.
 */
export interface SitePreset {
  /** Stable id used in the `set:preset:<id>` callback. */
  id: string;
  /** Button label shown in the preset picker. */
  label: string;
  subject: string;
  /** A full, multi-sentence brief describing the site, its tone and audience. */
  brief: string;
  websiteType: WebsiteType;
  pageCount: number;
  /** References a palette id in BRAND_PALETTES. */
  paletteId: string;
}

/**
 * Five hand-written presets spanning common site types. Each brief reads like a
 * real client would describe their business, so the content/design agents have
 * rich, concrete material to work from out of the box.
 */
export const SITE_PRESETS: SitePreset[] = [
  {
    id: 'coffee',
    label: '☕ Artisan coffee roastery',
    subject: 'artisan coffee roastery and café',
    brief:
      'A specialty coffee roastery and neighbourhood café that sources ' +
      'single-origin beans directly from small farms and roasts them in small ' +
      'batches on-site. The tone is warm, crafted and welcoming — for locals ' +
      'who care about where their coffee comes from and enjoy a calm space to ' +
      'work or meet. Highlight the roasting process, seasonal beans, a short ' +
      'food menu, and the in-house café experience. Audience: nearby ' +
      'professionals, students and coffee enthusiasts.',
    websiteType: WebsiteType.RESTAURANT,
    pageCount: 4,
    paletteId: 'amber',
  },
  {
    id: 'saas',
    label: '🚀 SaaS product launch',
    subject: 'B2B SaaS platform for project management',
    brief:
      'A modern SaaS platform that helps small and mid-sized teams plan work, ' +
      'track progress and collaborate in one place. The tone is confident, ' +
      'clean and benefit-led, aimed at busy team leads and operations managers ' +
      'evaluating tools. Emphasise the core features, time saved, seamless ' +
      'integrations, social proof from happy customers, and clear pricing ' +
      'tiers with a strong call to start a free trial.',
    websiteType: WebsiteType.LANDING,
    pageCount: 3,
    paletteId: 'indigo',
  },
  {
    id: 'portfolio',
    label: '🎨 Freelance designer portfolio',
    subject: 'freelance brand and web designer portfolio',
    brief:
      'A personal portfolio for an independent brand and web designer with ' +
      'several years of experience helping startups and small businesses look ' +
      'polished and distinctive. The tone is creative, personal and ' +
      'confident. Showcase selected projects, the design process, services ' +
      'offered, client testimonials, and an approachable about section, ' +
      'ending with an invitation to get in touch about new work.',
    websiteType: WebsiteType.PORTFOLIO,
    pageCount: 4,
    paletteId: 'rose',
  },
  {
    id: 'fitness',
    label: '💪 Boutique fitness studio',
    subject: 'boutique fitness and strength training studio',
    brief:
      'A boutique fitness studio offering small-group strength and ' +
      'conditioning classes led by certified coaches in a supportive, ' +
      'community-driven space. The tone is energetic, motivating and ' +
      'inclusive, welcoming all levels from beginners to seasoned athletes. ' +
      'Cover the class types and schedule, the coaching team, membership ' +
      'options, member success stories, and a clear prompt to book a free ' +
      'intro session.',
    websiteType: WebsiteType.COMPANY,
    pageCount: 5,
    paletteId: 'emerald',
  },
  {
    id: 'nonprofit',
    label: '❤️ Community non-profit',
    subject: 'community non-profit supporting local families',
    brief:
      'A grassroots non-profit that supports local families through food ' +
      'assistance, education programmes and community events, run largely by ' +
      'volunteers. The tone is compassionate, hopeful and trustworthy, ' +
      'speaking to potential donors, volunteers and the families it serves. ' +
      'Tell the organisation’s story and mission, describe the programmes and ' +
      'their impact, feature ways to donate or volunteer, and build trust ' +
      'with transparency about where support goes.',
    websiteType: WebsiteType.NONPROFIT,
    pageCount: 5,
    paletteId: 'teal',
  },
];

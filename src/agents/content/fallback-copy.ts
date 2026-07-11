import type { WebsiteSettings } from '../../common/interfaces/website-settings.interface';
import type {
  PageContent,
  SectionContent,
  SectionType,
  SiteContent,
  SiteStructure,
} from '../models';

interface CopyCtx {
  settings: WebsiteSettings;
  brandName: string;
  subject: string;
  brief: string;
}

const contactEmailFor = (brand: string): string =>
  `hello@${brand.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'website'}.com`;

/**
 * Deterministic, richly-written templated copy. Every section returns enough
 * substance — multi-sentence bodies, full card grids, real testimonials — to
 * stand on its own as a complete page, so even the fully-offline mock output
 * reads like a finished website rather than a skeleton.
 */
function sectionCopy(
  type: SectionType,
  key: string,
  c: CopyCtx,
  pageLabel: string,
): SectionContent {
  const { brandName, subject, brief } = c;
  const topic = subject || brandName;
  const briefLine =
    brief ||
    `${brandName} delivers ${topic} with craft, care, and consistency.`;

  switch (type) {
    case 'hero':
      return {
        key,
        type,
        heading: `${brandName}`,
        subheading: briefLine.slice(0, 160),
        body: `Welcome to ${brandName} — your trusted destination for ${topic}. We pair deep expertise with a genuine focus on the people we serve, turning ambitious goals into results you can measure.`,
        cta: { label: 'Get started', href: '#contact' },
      };
    case 'about':
      return {
        key,
        type,
        heading: `About ${brandName}`,
        subheading: `The story, the people, and the principles behind ${topic}.`,
        body: `${brandName} was built around a simple conviction: that ${topic} should be done properly, every single time. ${briefLine} Over the years we have refined a process that blends seasoned experience with a relentless attention to detail, and we measure our success by the outcomes our clients carry forward. We believe great work starts with listening — understanding what you actually need before a single decision is made — and ends with a partnership you can rely on long after the project ships.`,
        bullets: [
          'A decade of hands-on, real-world experience',
          'A clear, transparent process from first call to final handover',
          'Work shaped entirely around your goals and audience',
          'Honest communication and no hidden surprises',
        ],
      };
    case 'services':
      return {
        key,
        type,
        heading: 'What we offer',
        subheading: `A complete set of ${topic} services, designed to meet you wherever you are.`,
        items: [
          {
            title: 'Strategy & Consulting',
            text: `We start by understanding your goals, then map out a clear plan to deliver your ${topic} with confidence and zero guesswork.`,
          },
          {
            title: 'Design & Delivery',
            text: `Hands-on execution that brings ${topic} to life — thoughtfully crafted, rigorously tested, and built to last.`,
          },
          {
            title: 'Ongoing Support',
            text: 'Dedicated, responsive help after launch so your results keep compounding month after month.',
          },
          {
            title: 'Optimization & Growth',
            text: 'Continuous improvement backed by real data, so every decision moves you measurably forward.',
          },
        ],
      };
    case 'features':
      return {
        key,
        type,
        heading: 'Why choose us',
        subheading: `The advantages that make ${brandName} the right partner for ${topic}.`,
        items: [
          {
            title: 'Quality first',
            text: 'Every detail is considered, refined, and held to a standard we are proud to put our name on.',
          },
          {
            title: 'Fast turnaround',
            text: 'We move quickly and communicate clearly, without ever cutting the corners that matter.',
          },
          {
            title: 'Fair, transparent pricing',
            text: 'Clear costs agreed up front, with no hidden fees and no unwelcome surprises.',
          },
          {
            title: 'Real human support',
            text: 'Friendly, knowledgeable people who answer when you need them — not a ticket queue.',
          },
          {
            title: 'Proven track record',
            text: 'Hundreds of completed projects and a long list of clients who came back for more.',
          },
          {
            title: 'Tailored to you',
            text: `No templates, no one-size-fits-all — your ${topic} is built around your specific needs.`,
          },
        ],
      };
    case 'gallery':
      return {
        key,
        type,
        heading: 'Gallery',
        subheading: `A closer look at our ${topic} — moments, details, and finished work we are proud of.`,
      };
    case 'portfolio':
      return {
        key,
        type,
        heading: 'Selected work',
        subheading:
          'A few recent projects that show the range and depth of what we do.',
        items: [
          {
            title: 'Launch from the ground up',
            text: `A complete ${topic} engagement delivered end to end — from first sketch to a polished, fully launched result.`,
          },
          {
            title: 'A focused rebuild',
            text: 'A targeted project with measurable impact, completed on time and on budget.',
          },
          {
            title: 'A long-term partnership',
            text: 'An ongoing collaboration our client describes as the best decision they made all year.',
          },
          {
            title: 'A bold reinvention',
            text: 'A ground-up reimagining that helped our client stand out in a crowded market.',
          },
        ],
      };
    case 'testimonials':
      return {
        key,
        type,
        heading: 'What people say',
        subheading: 'Honest words from the clients we have worked alongside.',
        items: [
          {
            title: 'Alex M., Founder',
            text: `Working with ${brandName} was effortless from day one. They understood exactly what we needed, and the results speak for themselves.`,
          },
          {
            title: 'Jordan P., Director',
            text: 'Professional, responsive, and genuinely talented. They treated our project as if it were their own.',
          },
          {
            title: 'Sam R., Operations Lead',
            text: 'They exceeded our expectations from start to finish and made a complicated process feel simple.',
          },
          {
            title: 'Riley T., Marketing Manager',
            text: `${brandName} delivered ahead of schedule and stayed in touch every step of the way. We would recommend them without hesitation.`,
          },
        ],
      };
    case 'pricing':
      return {
        key,
        type,
        heading: 'Simple, transparent pricing',
        subheading:
          'Choose the plan that fits where you are today — upgrade whenever you are ready.',
        items: [
          {
            title: 'Starter',
            text: 'Everything you need to get going, with the essentials handled and a clear path to grow.',
          },
          {
            title: 'Professional',
            text: 'For growing needs and bigger ambitions — more capacity, more support, and priority attention.',
          },
          {
            title: 'Enterprise',
            text: 'Tailored scope, dedicated support, and a partnership built entirely around your organisation.',
          },
        ],
      };
    case 'team':
      return {
        key,
        type,
        heading: 'Meet the team',
        subheading: 'The people who will be looking after your project.',
        items: [
          {
            title: 'Casey Lee — Founder & Lead',
            text: 'Sets the vision and stays close to every project to make sure the bar stays high.',
          },
          {
            title: 'Robin Diaz — Operations',
            text: 'Keeps everything running smoothly so deadlines are met and nothing slips through the cracks.',
          },
          {
            title: 'Taylor Kim — Client Success',
            text: 'Your main point of contact, making sure you always feel informed and looked after.',
          },
          {
            title: 'Morgan Reyes — Specialist',
            text: 'Brings deep craft and a sharp eye for detail to the work that matters most.',
          },
        ],
      };
    case 'stats':
      return {
        key,
        type,
        heading: 'By the numbers',
        subheading: 'A snapshot of the results we have delivered.',
        items: [
          { title: '500+', text: 'Happy clients served' },
          { title: '10 yrs', text: 'Of hands-on experience' },
          { title: '98%', text: 'Would recommend us' },
          { title: '24/7', text: 'Support when it counts' },
        ],
      };
    case 'faq':
      return {
        key,
        type,
        heading: 'Frequently asked questions',
        subheading: 'Everything you might want to know before getting started.',
        items: [
          {
            title: 'How do we get started?',
            text: `Reach out through the contact form and we will arrange a quick call to scope your ${topic} together — no obligation.`,
          },
          {
            title: 'How long does a project take?',
            text: 'Most projects begin within a week of agreement, and we will give you a realistic timeline up front.',
          },
          {
            title: 'Do you offer ongoing support?',
            text: 'Yes — ongoing support and maintenance are available on every plan, so you are never left on your own.',
          },
          {
            title: 'How does pricing work?',
            text: 'We agree a clear, fixed scope and price before any work begins, so there are never any surprises.',
          },
          {
            title: 'What if my needs change?',
            text: 'No problem — our process is built to flex with you, and we will adjust the plan together as things evolve.',
          },
        ],
      };
    case 'cta':
      return {
        key,
        type,
        heading: 'Ready to begin?',
        subheading: `Let's make your ${topic} happen — it starts with a simple conversation.`,
        body: 'Tell us a little about what you have in mind and we will get back to you within one business day.',
        cta: { label: 'Contact us', href: '#contact' },
      };
    case 'contact':
      return {
        key,
        type,
        heading: 'Get in touch',
        subheading: 'We usually reply within one business day.',
        body: `Have a question or ready to start? Email us at ${contactEmailFor(brandName)} or send a message using the form below — we read every one and would love to hear from you.`,
      };
    case 'menu':
      return {
        key,
        type,
        heading: 'Our menu',
        subheading:
          'Made fresh, served with care — a taste of what awaits you.',
        items: [
          {
            title: 'Signature dish',
            text: 'A house favourite, prepared fresh daily from a recipe we have perfected over the years.',
          },
          {
            title: 'Seasonal special',
            text: 'Crafted from the best local produce, changing with the seasons to bring you peak flavour.',
          },
          {
            title: 'Small plates & sides',
            text: 'Perfect for sharing — a selection of favourites to round out any table.',
          },
          {
            title: 'Sweet finish',
            text: 'House-made desserts that are the perfect way to end your visit.',
          },
        ],
      };
    case 'blogList':
      return {
        key,
        type,
        heading: 'From the blog',
        subheading:
          'Ideas, insights, and stories from the world of ' + topic + '.',
        items: [
          {
            title: `Getting started with ${topic}`,
            text: 'Our practical, jargon-free introduction for anyone taking their first steps.',
          },
          {
            title: 'Lessons from the field',
            text: 'Hard-won insights from real projects — what worked, what did not, and why.',
          },
          {
            title: 'Tips & insights you can use today',
            text: 'Actionable ideas you can put to work straight away, no fluff included.',
          },
          {
            title: 'Where the industry is heading',
            text: 'Our take on the trends shaping the future and what they mean for you.',
          },
        ],
      };
    default:
      return { key, type, heading: pageLabel, body: briefLine };
  }
}

/** Build a complete, coherent SiteContent deterministically from the blueprint. */
export function buildFallbackContent(
  structure: SiteStructure,
  c: CopyCtx,
): SiteContent {
  const contactEmail = contactEmailFor(c.brandName);
  const pages: PageContent[] = structure.pages
    .filter((p) => !p.isLegal)
    .map((p) => ({
      key: p.key,
      title: p.isHome ? c.brandName : `${p.navLabel} — ${c.brandName}`,
      navLabel: p.navLabel,
      isHome: p.isHome,
      isLegal: false,
      metaDescription: `${p.navLabel} · ${c.brandName} — ${c.subject}`.slice(
        0,
        160,
      ),
      sections: p.sections.map((s) =>
        sectionCopy(s.type, s.key, c, p.navLabel),
      ),
    }));

  return {
    siteName: c.brandName,
    tagline: (c.brief || `${c.subject} done right`).slice(0, 80),
    contactEmail,
    footerAbout:
      `${c.brandName} — ${c.subject}. ${c.brief || `Dedicated to delivering ${c.subject || c.brandName} with craft and care.`}`.slice(
        0,
        260,
      ),
    pages,
  };
}

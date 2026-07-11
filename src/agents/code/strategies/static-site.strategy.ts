import { AssetType } from '../../../common/enums/generation.enums';
import { OutputType } from '../../../common/enums/output-type.enum';
import {
  textFile,
  type GeneratedFile,
  type GenerationContext,
} from '../../agent.types';
import type {
  ComponentPresets,
  ImageRef,
  PageContent,
  SectionContent,
  WebsiteDesignDoc,
} from '../../models';
import { buildScript } from '../assets/script';
import { buildTailwindConfig, buildTailwindLayer } from '../assets/tailwind';
import { escapeHtml } from '../html.util';
import type { CodeStrategy } from './code-strategy.interface';

interface NavItem {
  key: string;
  label: string;
  href: string;
}

/**
 * Renders a self-contained static HTML/JS website styled entirely with
 * TailwindCSS. Every visual decision comes from the per-site WebsiteDesignDoc:
 * the Tailwind Play CDN is loaded with an inline `tailwind.config` mapping the
 * doc's tokens (colours, fonts, radii, shadows, spacing, animations) onto
 * utility classes, and the markup below composes those utilities — plus the
 * doc's reusable component presets — into the page. A tiny CSS layer covers the
 * few effects utilities can't express (parallax, reveals, reduced-motion). Zero
 * build step: serve the folder as-is.
 */
export class StaticSiteStrategy implements CodeStrategy {
  readonly outputType = OutputType.STATIC;

  build(ctx: GenerationContext): GeneratedFile[] {
    const content = ctx.content!;
    const doc = this.doc(ctx);
    const files: GeneratedFile[] = [];

    // The custom CSS layer (fonts, reveal/parallax mechanics, reduced-motion).
    files.push(
      textFile(
        'assets/css/styles.css',
        buildTailwindLayer(doc),
        AssetType.STYLE,
      ),
    );
    files.push(textFile('assets/js/main.js', buildScript(), AssetType.SCRIPT));

    const nav: NavItem[] = content.pages
      .filter((p) => !p.isLegal)
      .map((p) => ({
        key: p.key,
        label: p.navLabel,
        href: this.hrefFor(p.key),
      }));

    for (const page of content.pages) {
      const fileName = page.isHome ? 'index.html' : `${page.key}.html`;
      files.push(
        textFile(
          fileName,
          this.renderPage(ctx, doc, page, nav),
          AssetType.PAGE,
          { isLegal: page.isLegal, title: page.title },
        ),
      );
    }
    return files;
  }

  /** The design doc is always present (Design agent sets it); fall back to a
   *  minimal default only defensively so rendering can never crash. */
  private doc(ctx: GenerationContext): WebsiteDesignDoc {
    if (ctx.designDoc) return ctx.designDoc;
    throw new Error('static strategy requires a design document');
  }

  private c(doc: WebsiteDesignDoc): ComponentPresets {
    return doc.components;
  }

  private hrefFor(key: string): string {
    return key === 'index' ? 'index.html' : `${key}.html`;
  }

  private renderPage(
    ctx: GenerationContext,
    doc: WebsiteDesignDoc,
    page: PageContent,
    nav: NavItem[],
  ): string {
    const dir = doc.meta.dir;
    const lang = doc.meta.locale;
    const hasHero = page.sections.some((s) => s.type === 'hero');

    const body =
      (hasHero ? '' : this.titleBand(doc, page.navLabel)) +
      page.sections
        .map((s, i) => this.renderSection(ctx, doc, page, s, i))
        .join('\n');

    return `<!doctype html>
<html lang="${escapeHtml(lang)}" dir="${dir}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(page.title)}</title>
  <meta name="description" content="${escapeHtml(page.metaDescription)}" />
  <meta property="og:title" content="${escapeHtml(page.title)}" />
  <meta property="og:description" content="${escapeHtml(page.metaDescription)}" />
  <meta property="og:type" content="website" />
  <link rel="icon" href="favicon.svg" type="image/svg+xml" />
  <script src="https://cdn.tailwindcss.com"></script>
  <script>${buildTailwindConfig(doc)}</script>
  <link rel="stylesheet" href="assets/css/styles.css" />
</head>
<body class="bg-bg-default text-text-primary font-body antialiased">
${this.renderHeader(ctx, doc, nav, page.key)}
<main>
${body}
</main>
${this.renderFooter(ctx, doc, nav)}
<script src="assets/js/main.js"></script>
</body>
</html>`;
  }

  private renderHeader(
    ctx: GenerationContext,
    doc: WebsiteDesignDoc,
    nav: NavItem[],
    currentKey: string,
  ): string {
    const content = ctx.content!;
    const solid = doc.variants.headerStyle === 'solid';
    const centered = doc.variants.headerStyle === 'centered';
    const bordered = doc.variants.headerStyle === 'bordered';

    const barBg = solid
      ? 'bg-primary-600'
      : 'bg-bg-default/90 backdrop-blur supports-[backdrop-filter]:bg-bg-default/75';
    const border = solid
      ? ''
      : bordered
        ? 'border-b-2 border-text-primary'
        : 'border-b border-neutral-200';
    const brandColor = solid ? 'text-white' : 'text-text-primary';
    const linkColor = solid
      ? 'text-white/90 hover:text-white'
      : 'text-text-secondary hover:text-primary-600';
    const toggleColor = solid ? 'text-white' : 'text-text-primary';

    const logo = ctx.logo
      ? `<img src="${escapeHtml(ctx.logo.refUrl)}" alt="${escapeHtml(content.siteName)} logo" class="h-8 w-auto" />`
      : '';
    const links = nav
      .map(
        (n) =>
          `<a href="${n.href}" class="${linkColor} font-medium transition-colors no-underline"${n.key === currentKey ? ' aria-current="page"' : ''}>${escapeHtml(n.label)}</a>`,
      )
      .join('\n        ');

    return `<header class="site-header sticky top-0 z-50 ${barBg} ${border}">
  <div class="${this.c(doc).container} flex items-center ${centered ? 'justify-center' : 'justify-between'} gap-4 h-[68px]">
    <a class="brand flex items-center gap-2.5 font-heading font-bold text-lg ${brandColor} no-underline" href="index.html">${logo}<span>${escapeHtml(content.siteName)}</span></a>
    <button class="nav-toggle md:hidden ${toggleColor} text-2xl leading-none" aria-label="Toggle navigation" aria-expanded="false">☰</button>
    <nav class="nav hidden md:flex items-center gap-6 ${centered ? 'flex-1 justify-center' : ''}">
        ${links}
    </nav>
  </div>
</header>`;
  }

  private renderFooter(
    ctx: GenerationContext,
    doc: WebsiteDesignDoc,
    nav: NavItem[],
  ): string {
    const content = ctx.content!;
    const navLinks = nav
      .map(
        (n) =>
          `<li><a href="${n.href}" class="text-footer-text hover:text-footer-heading no-underline transition-colors">${escapeHtml(n.label)}</a></li>`,
      )
      .join('\n          ');
    const credits = (ctx.images?.all ?? [])
      .filter((i) => i.author)
      .slice(0, 1)
      .map((i) => `Photos via ${escapeHtml(i.provider)}.`)
      .join(' ');
    return `<footer class="site-footer bg-footer text-footer-text">
  <div class="${this.c(doc).container} py-14">
    <div class="grid gap-8 md:grid-cols-[2fr_1fr_1fr]">
      <div>
        <h4 class="font-heading text-footer-heading font-semibold mb-2.5">${escapeHtml(content.siteName)}</h4>
        <p class="text-footer-text max-w-sm">${escapeHtml(content.footerAbout)}</p>
      </div>
      <div>
        <h4 class="font-heading text-footer-heading font-semibold mb-2.5">Pages</h4>
        <ul class="space-y-2 list-none p-0">
          ${navLinks}
        </ul>
      </div>
      <div>
        <h4 class="font-heading text-footer-heading font-semibold mb-2.5">Legal</h4>
        <ul class="space-y-2 list-none p-0">
          <li><a href="privacy.html" class="text-footer-text hover:text-footer-heading no-underline transition-colors">Privacy Policy</a></li>
          <li><a href="terms.html" class="text-footer-text hover:text-footer-heading no-underline transition-colors">Terms of Use</a></li>
        </ul>
      </div>
    </div>
    <div class="border-t border-footer-line mt-10 pt-5 text-sm text-footer-text/80">© <span data-year>2025</span> ${escapeHtml(content.siteName)}. All rights reserved. ${credits}</div>
  </div>
</footer>`;
  }

  private titleBand(doc: WebsiteDesignDoc, label: string): string {
    return `<section class="py-20 bg-bg-surface">
  <div class="${this.c(doc).container}"><h1 class="${this.c(doc).sectionHeading} text-4xl md:text-5xl">${escapeHtml(label)}</h1></div>
</section>`;
  }

  private images(ctx: GenerationContext, key: string): ImageRef[] {
    return ctx.images?.bySection[key] ?? [];
  }

  /** Standard vertical section padding + optional alternating surface band. */
  private sectionShell(
    doc: WebsiteDesignDoc,
    index: number,
    inner: string,
    opts: { id?: string; reveal?: boolean } = {},
  ): string {
    const alt =
      doc.variants.alternateSections && index % 2 === 1 ? ' bg-bg-surface' : '';
    const id = opts.id ? ` id="${escapeHtml(opts.id)}"` : '';
    const reveal = opts.reveal === false ? '' : ' data-reveal';
    return `<section${id} class="py-section-y${alt}"${reveal}>
  <div class="${this.c(doc).container}">
${inner}
  </div>
</section>`;
  }

  private renderSection(
    ctx: GenerationContext,
    doc: WebsiteDesignDoc,
    page: PageContent,
    s: SectionContent,
    index: number,
  ): string {
    const imgs = this.images(ctx, s.key);
    switch (s.type) {
      case 'hero':
        return this.hero(ctx, doc, page, s, imgs[0]);
      case 'about':
        return this.about(doc, index, s, imgs[0]);
      case 'gallery':
        return this.gallery(doc, index, s, imgs);
      case 'stats':
        return this.stats(doc, index, s);
      case 'faq':
        return this.faq(doc, index, s);
      case 'cta':
        return this.cta(doc, index, page, s);
      case 'contact':
        return this.contact(ctx, doc, index, s);
      case 'portfolio':
      case 'menu':
      case 'services':
      case 'features':
      case 'pricing':
      case 'team':
      case 'testimonials':
      case 'blogList':
        return this.cards(doc, index, s, imgs);
      default:
        return this.prose(doc, index, s);
    }
  }

  private hero(
    ctx: GenerationContext,
    doc: WebsiteDesignDoc,
    page: PageContent,
    s: SectionContent,
    img?: ImageRef,
  ): string {
    const layout = doc.variants.heroLayout;
    const centered = layout === 'centered';
    const align = centered
      ? 'text-center items-center'
      : 'text-left items-start';
    const contentWidth = centered ? 'max-w-3xl mx-auto' : 'max-w-2xl';
    const actionsJustify = centered ? 'justify-center' : 'justify-start';

    // Image hero: photo on a parallax layer behind a legibility overlay.
    // Image-free hero: animated brand gradient with floating orbs.
    const media = img
      ? `<div class="hero-media" style="background-image:url('${escapeHtml(img.src)}')"></div>
  <div class="absolute inset-0 bg-gradient-to-br from-neutral-900/70 to-neutral-900/40"></div>`
      : `<div class="absolute inset-0 bg-gradient-to-br from-primary-600 to-accent-500 animate-hero-pan" style="background-size:200% 200%"></div>
  <div class="absolute -top-32 -right-24 w-96 h-96 rounded-full bg-white/15 blur-2xl animate-float"></div>
  <div class="absolute -bottom-36 -left-20 w-80 h-80 rounded-full bg-white/10 blur-2xl animate-float" style="animation-delay:2s"></div>`;

    const href = this.resolveAnchor(page, s.cta?.href ?? '#contact');
    const cta = s.cta
      ? `<div class="mt-7 flex flex-wrap gap-3 ${actionsJustify}">
        <a class="${this.c(doc).buttonSecondary} animate-fade-in-up" href="${escapeHtml(href)}">${escapeHtml(s.cta.label)}</a>
      </div>`
      : '';

    return `<section class="hero relative overflow-hidden text-white py-32 md:py-40">
  ${media}
  <div class="${this.c(doc).container} relative z-10">
    <div class="flex flex-col ${align} ${contentWidth}">
      <h1 class="font-heading font-bold text-white text-4xl md:text-6xl leading-tight animate-fade-in-up">${escapeHtml(s.heading)}</h1>
      ${s.subheading ? `<p class="mt-4 text-lg md:text-xl text-white/90 animate-fade-in-up" style="animation-delay:.12s">${escapeHtml(s.subheading)}</p>` : ''}
      ${cta}
    </div>
  </div>
</section>`;
  }

  private about(
    doc: WebsiteDesignDoc,
    index: number,
    s: SectionContent,
    img?: ImageRef,
  ): string {
    const bullets = s.bullets?.length
      ? `<ul class="mt-5 space-y-2.5 list-none p-0">${s.bullets
          .map(
            (b) =>
              `<li class="relative pl-7 text-text-secondary before:content-['✓'] before:absolute before:left-0 before:text-primary-600 before:font-bold">${escapeHtml(b)}</li>`,
          )
          .join('')}</ul>`
      : '';
    const image = img
      ? `<div class="card-media overflow-hidden rounded-image shadow-lg"><img src="${escapeHtml(img.src)}" alt="${escapeHtml(img.alt)}" loading="lazy" class="w-full h-full object-cover" /></div>`
      : '';
    const split = Boolean(image);
    const inner = split
      ? `    <div class="grid gap-10 md:grid-cols-2 items-center">
      <div>
        <h2 class="${this.c(doc).sectionHeading}">${escapeHtml(s.heading)}</h2>
        ${s.body ? `<p class="mt-4 text-text-secondary">${escapeHtml(s.body)}</p>` : ''}
        ${bullets}
      </div>
      ${image}
    </div>`
      : `    <div class="max-w-2xl">
      <h2 class="${this.c(doc).sectionHeading}">${escapeHtml(s.heading)}</h2>
      ${s.body ? `<p class="mt-4 text-text-secondary">${escapeHtml(s.body)}</p>` : ''}
      ${bullets}
    </div>`;
    return this.sectionShell(doc, index, inner, { id: 'about' });
  }

  private cards(
    doc: WebsiteDesignDoc,
    index: number,
    s: SectionContent,
    imgs: ImageRef[],
  ): string {
    const items = s.items ?? [];
    // All-or-nothing imagery: illustrate only when EVERY card has its own image,
    // else fall back to a uniform icon treatment so the grid never reads ragged.
    const withMedia = items.length > 0 && imgs.length >= items.length;
    const cards = items
      .map((it, i) => {
        if (withMedia) {
          return `<article class="${this.c(doc).cardInteractive} !p-0">
        <div class="card-media overflow-hidden"><img src="${escapeHtml(imgs[i].src)}" alt="${escapeHtml(imgs[i].alt)}" loading="lazy" class="w-full h-48 object-cover" /></div>
        <div class="p-6"><h3 class="font-heading font-semibold text-lg mb-1.5">${escapeHtml(it.title)}</h3><p class="text-text-secondary m-0">${escapeHtml(it.text)}</p></div>
      </article>`;
        }
        return `<article class="${this.c(doc).cardInteractive}">
        <div class="inline-flex items-center justify-center mb-4 rounded-card bg-primary-500/10 text-primary-600 text-2xl" aria-hidden="true" style="width:52px;height:52px">${this.cardGlyph(i)}</div>
        <h3 class="font-heading font-semibold text-lg mb-1.5">${escapeHtml(it.title)}</h3><p class="text-text-secondary m-0">${escapeHtml(it.text)}</p>
      </article>`;
      })
      .join('\n      ');
    const inner = `    <div class="max-w-2xl mx-auto text-center mb-9">
      <h2 class="${this.c(doc).sectionHeading}">${escapeHtml(s.heading)}</h2>
      ${s.subheading ? `<p class="mt-3 text-text-muted">${escapeHtml(s.subheading)}</p>` : ''}
    </div>
    <div class="grid gap-gap sm:grid-cols-2 lg:grid-cols-3" data-reveal-group>
      ${cards}
    </div>`;
    return this.sectionShell(doc, index, inner, { id: s.type, reveal: true });
  }

  /** A small, neutral glyph for image-free concept cards. Purely decorative. */
  private cardGlyph(i: number): string {
    const glyphs = ['◆', '✦', '▲', '●', '✚', '◈'];
    return glyphs[i % glyphs.length];
  }

  private gallery(
    doc: WebsiteDesignDoc,
    index: number,
    s: SectionContent,
    imgs: ImageRef[],
  ): string {
    const images = imgs
      .map(
        (i) =>
          `<div class="card-media overflow-hidden rounded-image"><img src="${escapeHtml(i.src)}" alt="${escapeHtml(i.alt)}" loading="lazy" class="w-full h-56 object-cover" /></div>`,
      )
      .join('\n      ');
    const inner = `    <div class="max-w-2xl mx-auto text-center mb-9">
      <h2 class="${this.c(doc).sectionHeading}">${escapeHtml(s.heading)}</h2>
    </div>
    <div class="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3" data-reveal-group>
      ${images || '<p class="text-text-muted">Gallery coming soon.</p>'}
    </div>`;
    return this.sectionShell(doc, index, inner, { reveal: true });
  }

  private stats(
    doc: WebsiteDesignDoc,
    index: number,
    s: SectionContent,
  ): string {
    const items = (s.items ?? [])
      .map(
        (it) =>
          `<div class="${this.c(doc).card} text-center">
        <div class="font-heading text-4xl font-extrabold text-primary-600">${escapeHtml(it.title)}</div>
        <div class="text-text-muted mt-1">${escapeHtml(it.text)}</div>
      </div>`,
      )
      .join('\n      ');
    const inner = `    <div class="grid gap-gap sm:grid-cols-2 lg:grid-cols-4" data-reveal-group>
      ${items}
    </div>`;
    return this.sectionShell(doc, index, inner, { reveal: true });
  }

  private faq(doc: WebsiteDesignDoc, index: number, s: SectionContent): string {
    const items = (s.items ?? [])
      .map(
        (it) =>
          `<details class="border border-neutral-200 rounded-card bg-bg-surface px-5 py-4 mb-2.5">
        <summary class="font-semibold cursor-pointer">${escapeHtml(it.title)}</summary>
        <p class="mt-2 text-text-secondary">${escapeHtml(it.text)}</p>
      </details>`,
      )
      .join('\n      ');
    const inner = `    <div class="max-w-3xl mx-auto">
      <h2 class="${this.c(doc).sectionHeading} mb-8">${escapeHtml(s.heading)}</h2>
      ${items}
    </div>`;
    return this.sectionShell(doc, index, inner);
  }

  private cta(
    doc: WebsiteDesignDoc,
    index: number,
    page: PageContent,
    s: SectionContent,
  ): string {
    const href = this.resolveAnchor(page, s.cta?.href ?? '#contact');
    return `<section class="py-section-y" data-reveal>
  <div class="${this.c(doc).container}">
    <div class="relative overflow-hidden rounded-card bg-gradient-to-br from-primary-600 to-accent-500 text-white text-center px-6 py-16">
      <h2 class="font-heading font-bold text-white text-3xl md:text-4xl">${escapeHtml(s.heading)}</h2>
      ${s.subheading ? `<p class="mt-3 text-white/90 max-w-2xl mx-auto">${escapeHtml(s.subheading)}</p>` : ''}
      ${s.cta ? `<div class="mt-7 flex justify-center"><a class="${this.c(doc).buttonSecondary}" href="${escapeHtml(href)}">${escapeHtml(s.cta.label)}</a></div>` : ''}
    </div>
  </div>
</section>`;
  }

  private contact(
    ctx: GenerationContext,
    doc: WebsiteDesignDoc,
    index: number,
    s: SectionContent,
  ): string {
    const email = ctx.content!.contactEmail;
    const inner = `    <div class="max-w-xl">
      <h2 class="${this.c(doc).sectionHeading}">${escapeHtml(s.heading)}</h2>
      ${s.subheading ? `<p class="mt-3 text-text-muted">${escapeHtml(s.subheading)}</p>` : ''}
      ${s.body ? `<p class="mt-3 text-text-secondary">${escapeHtml(s.body)}</p>` : ''}
      <form class="mt-6 grid gap-3" action="mailto:${escapeHtml(email)}" method="post" enctype="text/plain">
        <input class="${this.c(doc).input}" type="text" name="name" placeholder="Your name" required />
        <input class="${this.c(doc).input}" type="email" name="email" placeholder="Your email" required />
        <textarea class="${this.c(doc).input}" name="message" rows="4" placeholder="How can we help?" required></textarea>
        <button class="${this.c(doc).buttonPrimary} w-full" type="submit">Send message</button>
      </form>
    </div>`;
    return this.sectionShell(doc, index, inner, { id: 'contact' });
  }

  private prose(
    doc: WebsiteDesignDoc,
    index: number,
    s: SectionContent,
  ): string {
    const inner = `    <div class="max-w-3xl prose-neutral">
      <h2 class="${this.c(doc).sectionHeading} mb-4">${escapeHtml(s.heading)}</h2>
      ${s.body ? `<p class="text-text-secondary">${escapeHtml(s.body)}</p>` : ''}
    </div>`;
    return this.sectionShell(doc, index, inner);
  }

  /** Keep on-page anchors on the home page; point them at the home anchor
   *  from secondary pages. */
  private resolveAnchor(page: PageContent, href: string): string {
    if (!href.startsWith('#')) return href;
    return page.isHome ? href : `index.html${href}`;
  }
}

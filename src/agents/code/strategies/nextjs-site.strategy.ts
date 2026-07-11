import { AssetType } from '../../../common/enums/generation.enums';
import { OutputType } from '../../../common/enums/output-type.enum';
import { slugify } from '../../../common/utils/slugify';
import {
  textFile,
  type GeneratedFile,
  type GenerationContext,
} from '../../agent.types';
import type { PageContent } from '../../models';
import { buildStylesheet } from '../assets/stylesheet';
import type { CodeStrategy } from './code-strategy.interface';
import {
  NEXT_CONFIG,
  NEXT_ENV_D,
  NEXT_FOOTER,
  NEXT_GITIGNORE,
  NEXT_GLOBAL_TYPES,
  NEXT_HEADER,
  NEXT_LAYOUT,
  NEXT_NAVSCRIPT,
  NEXT_SECTION,
  NEXT_TSCONFIG,
  nextPackageJson,
  nextReadme,
} from './nextjs-templates';

/** Renders a Next.js (App Router) project. Content is serialized to
 *  lib/site.ts and rendered by generic, reusable components. */
export class NextjsSiteStrategy implements CodeStrategy {
  readonly outputType = OutputType.NEXTJS;

  build(ctx: GenerationContext): GeneratedFile[] {
    const content = ctx.content!;
    const files: GeneratedFile[] = [];

    files.push(
      textFile(
        'app/globals.css',
        buildStylesheet(
          ctx.settings.primaryColor,
          ctx.settings.accentColor,
          ctx.design,
        ),
        AssetType.STYLE,
      ),
    );

    files.push(
      textFile('components/Header.tsx', NEXT_HEADER, AssetType.SCRIPT),
    );
    files.push(
      textFile('components/Footer.tsx', NEXT_FOOTER, AssetType.SCRIPT),
    );
    files.push(
      textFile('components/NavScript.tsx', NEXT_NAVSCRIPT, AssetType.SCRIPT),
    );
    files.push(
      textFile('components/Section.tsx', NEXT_SECTION, AssetType.SCRIPT),
    );
    files.push(
      textFile('lib/site.ts', this.buildSiteData(ctx), AssetType.SCRIPT),
    );
    files.push(textFile('app/layout.tsx', NEXT_LAYOUT, AssetType.PAGE));

    for (const page of content.pages) {
      const route = page.isHome ? 'app/page.tsx' : `app/${page.key}/page.tsx`;
      const prefix = page.isHome ? '..' : '../..';
      files.push(
        textFile(route, this.buildPageFile(page, prefix), AssetType.PAGE, {
          isLegal: page.isLegal,
        }),
      );
    }

    const name = slugify(content.siteName, 'generated-site');
    files.push(
      textFile('package.json', nextPackageJson(name), AssetType.CONFIG),
    );
    files.push(textFile('next.config.mjs', NEXT_CONFIG, AssetType.CONFIG));
    files.push(textFile('tsconfig.json', NEXT_TSCONFIG, AssetType.CONFIG));
    files.push(textFile('next-env.d.ts', NEXT_ENV_D, AssetType.CONFIG));
    files.push(textFile('.gitignore', NEXT_GITIGNORE, AssetType.CONFIG));
    files.push(
      textFile('README.md', nextReadme(content.siteName), AssetType.CONFIG),
    );

    return files;
  }

  private buildSiteData(ctx: GenerationContext): string {
    const content = ctx.content!;
    const data = {
      siteName: content.siteName,
      tagline: content.tagline,
      contactEmail: content.contactEmail,
      footerAbout: content.footerAbout,
      primaryColor: ctx.settings.primaryColor,
      accentColor: ctx.settings.accentColor,
      lang: ctx.settings.languageCode,
      dir: ctx.settings.direction,
      logo: ctx.logo?.refUrl ?? null,
      nav: content.pages
        .filter((p) => !p.isLegal)
        .map((p) => ({
          key: p.key,
          label: p.navLabel,
          href: p.isHome ? '/' : `/${p.key}`,
        })),
      pages: content.pages.map((p) => ({
        key: p.key,
        title: p.title,
        navLabel: p.navLabel,
        metaDescription: p.metaDescription,
        isHome: p.isHome,
        isLegal: p.isLegal,
        sections: p.sections.map((s) => ({
          key: s.key,
          type: s.type,
          heading: s.heading,
          subheading: s.subheading,
          body: s.body,
          bullets: s.bullets,
          items: s.items,
          cta: s.cta,
          images: (ctx.images?.bySection[s.key] ?? []).map((i) => ({
            src: i.src,
            alt: i.alt,
          })),
        })),
      })),
    };

    return (
      NEXT_GLOBAL_TYPES +
      '\nexport const siteData: SiteData = ' +
      JSON.stringify(data, null, 2) +
      ';\n\n' +
      'export function pageByKey(key: string): PageData | undefined {\n' +
      '  return siteData.pages.find((p) => p.key === key);\n' +
      '}\n'
    );
  }

  private buildPageFile(page: PageContent, prefix: string): string {
    const metaTitle = page.isHome
      ? ''
      : `title: ${JSON.stringify(page.navLabel)}, `;
    return `import React from 'react';
import type { Metadata } from 'next';
import { Section } from '${prefix}/components/Section';
import { pageByKey } from '${prefix}/lib/site';

const page = pageByKey(${JSON.stringify(page.key)})!;

export const metadata: Metadata = { ${metaTitle}description: ${JSON.stringify(page.metaDescription)} };

export default function Page() {
  return <>{page.sections.map((s) => <Section key={s.key} s={s} page={page} />)}</>;
}
`;
  }
}

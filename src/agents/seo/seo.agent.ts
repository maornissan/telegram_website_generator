import { Injectable } from '@nestjs/common';
import { AgentKey, AssetType } from '../../common/enums/generation.enums';
import { OutputType } from '../../common/enums/output-type.enum';
import { addFile, textFile } from '../agent.types';
import type { Agent, GenerationContext, StepReporter } from '../agent.types';
import { PathConventions } from '../code/path-conventions';
import { escapeHtml } from '../code/html.util';

const BASE_URL = 'https://www.example.com';

/**
 * Agent H — adds SEO/metadata files: sitemap.xml, robots.txt, a favicon, and a
 * web manifest. Page <head> meta is emitted by Agent D; this fills in the
 * site-level discovery assets.
 */
@Injectable()
export class SeoAgent implements Agent {
  readonly key = AgentKey.SEO;
  readonly title = 'SEO';

  run(ctx: GenerationContext, report: StepReporter): Promise<void> {
    if (!ctx.content) throw new Error('seo agent requires content');
    const paths = new PathConventions(ctx.settings.outputType);
    const isNext = ctx.settings.outputType === OutputType.NEXTJS;

    const urls = ctx.content.pages.map((p) =>
      p.isHome ? '/' : isNext ? `/${p.key}` : `/${p.key}.html`,
    );

    addFile(
      ctx,
      textFile(
        paths.rootFile('sitemap.xml'),
        this.sitemap(urls),
        AssetType.META,
      ),
    );
    addFile(
      ctx,
      textFile(paths.rootFile('robots.txt'), this.robots(), AssetType.META),
    );
    addFile(
      ctx,
      textFile(
        paths.rootFile('favicon.svg'),
        this.favicon(
          ctx.brandName,
          ctx.settings.primaryColor,
          ctx.settings.accentColor,
        ),
        AssetType.META,
      ),
    );
    addFile(
      ctx,
      textFile(
        paths.rootFile('site.webmanifest'),
        this.manifest(ctx.content.siteName, ctx.settings.primaryColor),
        AssetType.META,
      ),
    );

    report.progress('Added sitemap, robots.txt, favicon & web manifest', {
      urls: urls.length,
    });
    return Promise.resolve();
  }

  private sitemap(urls: string[]): string {
    const today = new Date().toISOString().slice(0, 10);
    const entries = urls
      .map(
        (u) =>
          `  <url><loc>${escapeHtml(BASE_URL + u)}</loc><lastmod>${today}</lastmod></url>`,
      )
      .join('\n');
    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
  }

  private robots(): string {
    return `User-agent: *
Allow: /
Sitemap: ${BASE_URL}/sitemap.xml
`;
  }

  private favicon(brand: string, primary: string, accent: string): string {
    const initial = escapeHtml((brand.trim()[0] ?? 'W').toUpperCase());
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${primary}"/><stop offset="1" stop-color="${accent}"/>
  </linearGradient></defs>
  <rect width="64" height="64" rx="14" fill="url(#g)"/>
  <text x="32" y="34" fill="#fff" font-family="system-ui, sans-serif" font-size="34"
        font-weight="700" text-anchor="middle" dominant-baseline="central">${initial}</text>
</svg>
`;
  }

  private manifest(name: string, themeColor: string): string {
    return JSON.stringify(
      {
        name,
        short_name: name.slice(0, 12),
        start_url: '/',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: themeColor,
        icons: [{ src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' }],
      },
      null,
      2,
    );
  }
}

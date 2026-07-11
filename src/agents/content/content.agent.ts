import { Injectable } from '@nestjs/common';
import { AgentKey } from '../../common/enums/generation.enums';
import { extractJson } from '../../llm/json.util';
import { LlmService } from '../../llm/llm.service';
import type { Agent, GenerationContext, StepReporter } from '../agent.types';
import type { ListItem, SiteContent } from '../models';
import { buildFallbackContent } from './fallback-copy';
import { legalPageContent } from './legal-templates';

interface LlmSectionOverride {
  heading?: string;
  subheading?: string;
  body?: string;
  bullets?: string[];
  items?: ListItem[];
}

interface LlmDraft {
  siteName?: string;
  tagline?: string;
  contactEmail?: string;
  footerAbout?: string;
  pages?: Record<string, { title?: string; metaDescription?: string }>;
  sections?: Record<string, LlmSectionOverride>;
}

/**
 * Agent A — produces the site copy. It always builds coherent templated copy
 * first (guaranteeing completeness), then, when a real LLM is configured,
 * overlays higher-quality, on-topic, localized copy keyed by section. Legal
 * pages are filled from deterministic templates regardless.
 */
@Injectable()
export class ContentAgent implements Agent {
  readonly key = AgentKey.CONTENT;
  readonly title = 'Content';

  constructor(private readonly llm: LlmService) {}

  async run(ctx: GenerationContext, report: StepReporter): Promise<void> {
    if (!ctx.structure) throw new Error('content agent requires a structure');
    const { settings, brandName } = ctx;

    const copyCtx = {
      settings,
      brandName,
      subject: settings.subject,
      brief: settings.brief,
    };

    const content = buildFallbackContent(ctx.structure, copyCtx);

    if (this.llm.isReal) {
      try {
        const raw = await this.llm.complete(
          [{ role: 'user', content: this.buildPrompt(ctx, content) }],
          {
            system:
              'You are a senior website copywriter. Write rich, specific, ' +
              'on-brand copy — never thin or generic. Respond with a single ' +
              'valid JSON object only — no markdown, no commentary.',
            maxTokens: 8192,
            json: true,
          },
        );
        this.mergeOverride(content, extractJson<LlmDraft>(raw));
        ctx.usedRealProviders = true;
        report.progress(
          `Wrote copy for ${content.pages.length} page(s) via LLM`,
        );
      } catch (err) {
        report.warn(
          `LLM copy failed (${(err as Error).message}); used templated copy`,
        );
      }
    } else {
      report.progress(
        `Generated templated copy for ${content.pages.length} page(s)`,
      );
    }

    // Always-included legal pages.
    content.pages.push(
      legalPageContent('privacy', brandName, content.contactEmail),
    );
    content.pages.push(
      legalPageContent('terms', brandName, content.contactEmail),
    );

    ctx.content = content;
    report.progress(
      `Copy ready: ${content.pages.length} pages (incl. privacy & terms)`,
      {
        pages: content.pages.length,
        siteName: content.siteName,
        language: settings.languageName,
      },
    );
  }

  private buildPrompt(ctx: GenerationContext, base: SiteContent): string {
    const { settings, brandName } = ctx;
    const blueprint = base.pages.map((p) => ({
      page: p.key,
      sections: p.sections.map((s) => ({ key: s.key, type: s.type })),
    }));

    return [
      `Write website copy in ${settings.languageName} (language code ${settings.languageCode}).`,
      `Brand name: ${brandName}`,
      `Website type: ${settings.websiteType}`,
      `Subject: ${settings.subject}`,
      `Brief: ${settings.brief || '(none provided)'}`,
      '',
      'Fill in copy for EVERY section key below. Write substantial, concrete,',
      'engaging copy that reads like a real, finished, professional website —',
      'never thin placeholders. Match the section "type" to an appropriate shape:',
      '- hero/about/cta: heading + subheading + a meaty multi-sentence body (about',
      '  uses 3–5 sentences plus 3–4 bullets).',
      '- services/features/testimonials/pricing/team/faq/menu/portfolio/blogList:',
      '  an "items" array of { title, text } with 4–6 items, each text being 1–2',
      '  full, specific sentences (FAQ answers can be longer).',
      '- gallery: a heading and a short subheading.',
      'Use the subject and brief to make every line specific to this business —',
      'mention what they actually do, who they serve, and why they are trusted.',
      '',
      'Section blueprint (JSON):',
      JSON.stringify(blueprint),
      '',
      'Return JSON shaped exactly like:',
      '{',
      '  "siteName": string, "tagline": string, "contactEmail": string, "footerAbout": string,',
      '  "pages": { "<pageKey>": { "title": string, "metaDescription": string } },',
      '  "sections": { "<sectionKey>": { "heading": string, "subheading"?: string, "body"?: string, "bullets"?: string[], "items"?: [{"title": string, "text": string}] } }',
      '}',
    ].join('\n');
  }

  private mergeOverride(content: SiteContent, draft: LlmDraft): void {
    if (draft.siteName) content.siteName = draft.siteName;
    if (draft.tagline) content.tagline = draft.tagline;
    if (draft.contactEmail) content.contactEmail = draft.contactEmail;
    if (draft.footerAbout) content.footerAbout = draft.footerAbout;

    for (const page of content.pages) {
      const pageOverride = draft.pages?.[page.key];
      if (pageOverride?.title) page.title = pageOverride.title;
      if (pageOverride?.metaDescription) {
        page.metaDescription = pageOverride.metaDescription;
      }
      for (const section of page.sections) {
        const o = draft.sections?.[section.key];
        if (!o) continue;
        if (o.heading) section.heading = o.heading;
        if (o.subheading) section.subheading = o.subheading;
        if (o.body) section.body = o.body;
        if (o.bullets?.length) section.bullets = o.bullets;
        if (o.items?.length) section.items = o.items;
      }
    }
  }
}

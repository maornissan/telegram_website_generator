import { Injectable } from '@nestjs/common';
import { AgentKey } from '../../common/enums/generation.enums';
import { LlmService } from '../../llm/llm.service';
import type { Agent, GenerationContext, StepReporter } from '../agent.types';
import { extractKeywords } from './keyword.util';

/** Target size of the keyword set. The Images agent uses these to build stock
 *  queries; 3–5 concise terms give good coverage while staying on-topic. */
const MIN_KEYWORDS = 3;
const MAX_KEYWORDS = 5;

/** Generic terms that make poor image queries. Stripped from both the LLM's
 *  output and the deterministic fallback so searches stay specific. */
const NOISE = new Set([
  'website',
  'site',
  'web',
  'page',
  'pages',
  'online',
  'company',
  'business',
  'services',
  'service',
]);

/**
 * Agent K — derives concise image-search keywords from the subject and brief.
 *
 * With a real LLM it asks the model for 3–5 stock-photo search phrases tailored
 * to the business (e.g. ["modern office", "team collaboration", "technology"]),
 * which produce far more relevant photos than raw stopword removal. Offline — or
 * when the call fails or returns nothing usable — it falls back to deterministic
 * `keyword-extractor` output so the pipeline always has a usable seed.
 *
 * Runs alongside Content/Logo and before Images.
 */
@Injectable()
export class KeywordsAgent implements Agent {
  readonly key = AgentKey.KEYWORDS;
  readonly title = 'Keywords';

  constructor(private readonly llm: LlmService) {}

  async run(ctx: GenerationContext, report: StepReporter): Promise<void> {
    const { subject, brief, languageCode } = ctx.settings;

    const { data, source } = await this.llm.json<string[]>({
      system:
        'You extract concise stock-photo search keywords for a website so it ' +
        'can be illustrated with relevant, on-topic imagery.',
      prompt: this.buildPrompt(ctx),
      schemaHint: '["modern office", "team collaboration", "technology"]',
      // Deterministic offline fallback: strip stopwords from subject+brief.
      fallback: () => [
        ...extractKeywords(subject, languageCode),
        ...extractKeywords(brief, languageCode),
      ],
      maxTokens: 200,
      temperature: 0.4,
    });

    const keywords = this.clean(data);

    // Always leave the pipeline a usable seed even when both the LLM and the
    // fallback come up empty (e.g. a subject made entirely of noise terms).
    if (keywords.length === 0 && subject.trim()) {
      keywords.push(subject.trim());
    }

    if (source === 'llm') ctx.usedRealProviders = true;
    ctx.keywords = keywords;
    report.progress(
      keywords.length
        ? `Extracted ${keywords.length} keyword(s) via ${source}: ${keywords.join(', ')}`
        : 'No keywords extracted',
      { keywords: keywords.length, source },
    );
  }

  private buildPrompt(ctx: GenerationContext): string {
    const { settings, brandName } = ctx;
    return [
      'Given this website info:',
      `- Brand: ${brandName}`,
      `- Website type: ${settings.websiteType}`,
      `- Subject: ${settings.subject}`,
      `- Brief: ${settings.brief || '(none provided)'}`,
      '',
      `Return ${MIN_KEYWORDS}-${MAX_KEYWORDS} concise image search keywords that`,
      'would find relevant stock photos for this website. Each keyword should be',
      '1–3 words describing a concrete, photographable scene or subject — not',
      'abstract concepts. Prefer specific over generic.',
      'Return ONLY a JSON array of strings.',
    ].join('\n');
  }

  /**
   * Normalise a raw keyword list (from either source) into a clean set: coerce
   * to trimmed non-empty strings, lowercase for consistent stock queries, drop
   * noise terms, de-duplicate, and cap at MAX_KEYWORDS.
   */
  private clean(raw: unknown): string[] {
    const list = Array.isArray(raw) ? raw : [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const entry of list) {
      if (typeof entry !== 'string') continue;
      const kw = entry.trim().toLowerCase();
      if (kw.length < 2 || NOISE.has(kw) || seen.has(kw)) continue;
      seen.add(kw);
      out.push(kw);
      if (out.length >= MAX_KEYWORDS) break;
    }
    return out;
  }
}

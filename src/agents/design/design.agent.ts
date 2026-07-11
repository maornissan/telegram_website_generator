import { Injectable } from '@nestjs/common';
import { AgentKey } from '../../common/enums/generation.enums';
import { extractJson } from '../../llm/json.util';
import { LlmService } from '../../llm/llm.service';
import type { Agent, GenerationContext, StepReporter } from '../agent.types';
import type { DesignSystem } from '../models';
import { buildDesignDoc } from './design-doc.util';
import {
  BUTTON_SHAPES,
  CARD_STYLES,
  DENSITIES,
  designFromSeed,
  FONT_PAIRS,
  hashSeed,
  HEADER_STYLES,
  HERO_LAYOUTS,
  IMAGERY_LEVELS,
  planImages,
  sanitizeDesign,
  SHAPES,
  TONES,
} from './design.util';

/** Shape of the LLM's design draft (all optional — sanitized against a seed). */
interface LlmDesignDraft extends Partial<DesignSystem> {
  fontPairName?: string;
}

/**
 * Agent J — invents the website's *visual identity*: font pairing, colour tone,
 * and the layout variants for the hero, header, cards, shapes, and spacing.
 *
 * Why this exists: the Structure agent already varies the page/section
 * *composition* per site, but until now every site shared one fixed stylesheet,
 * so they all looked the same. This agent produces a per-site design system the
 * stylesheet turns into bespoke CSS, so two sites — even of the same type — look
 * meaningfully different while each stays coherent, modern, and tasteful.
 *
 * Both paths draw from the same curated vocabularies (see design.util), so the
 * output is always renderable. With a real LLM it picks a combination tailored
 * to the subject/brief; offline (or on failure) it picks deterministically from
 * a subject-derived seed — still different per subject, just not LLM-guided.
 */
@Injectable()
export class DesignAgent implements Agent {
  readonly key = AgentKey.DESIGN;
  readonly title = 'Design';

  constructor(private readonly llm: LlmService) {}

  async run(ctx: GenerationContext, report: StepReporter): Promise<void> {
    if (!ctx.structure) throw new Error('design agent requires a structure');
    const seed = hashSeed(
      `${ctx.jobId}|${ctx.settings.subject}|${ctx.brandName}`,
    );
    const base = designFromSeed(seed);
    let design = base;

    if (this.llm.isReal) {
      try {
        const raw = await this.llm.complete(
          [{ role: 'user', content: this.buildPrompt(ctx) }],
          {
            system:
              'You are a senior brand and web designer with great taste. ' +
              'Choose a cohesive, modern visual identity tailored to the ' +
              'business. Respond with a single valid JSON object only — no ' +
              'markdown, no commentary.',
            maxTokens: 1200,
            temperature: 0.9,
            json: true,
          },
        );
        design = sanitizeDesign(extractJson<LlmDesignDraft>(raw), base);
        ctx.usedRealProviders = true;
        report.progress('LLM designed a bespoke visual identity');
      } catch (err) {
        report.warn(
          `LLM design failed (${(err as Error).message}); used seeded design`,
        );
      }
    } else {
      report.progress('Composed a seeded visual identity');
    }

    ctx.design = design;

    // Materialise the rich, token-driven design document the Tailwind renderer
    // interprets: colour scales derived from the brand colours, font stacks,
    // radii, shadows, spacing rhythm, component presets and animations.
    ctx.designDoc = buildDesignDoc(design, {
      primary: ctx.settings.primaryColor,
      accent: ctx.settings.accentColor,
      title: ctx.brandName,
      description: ctx.settings.brief || ctx.settings.subject,
      locale: ctx.settings.languageCode,
      dir: ctx.settings.direction,
    });

    // The design — not the user — decides where imagery goes and how much.
    const plan = planImages(ctx.structure, design.imageryLevel);
    ctx.imagePlan = plan;

    report.progress(
      `Design: ${design.fonts.heading}/${design.fonts.body}, ${design.tone} tone, ` +
        `${design.heroLayout} hero, ${design.cardStyle} cards, ${design.shape} shapes`,
      {
        fonts: `${design.fonts.heading} + ${design.fonts.body}`,
        tone: design.tone,
        heroLayout: design.heroLayout,
        headerStyle: design.headerStyle,
        cardStyle: design.cardStyle,
        shape: design.shape,
        density: design.density,
      },
    );
    report.progress(
      `Imagery: ${design.imageryLevel} — ${plan.total} image(s) across ` +
        `${plan.sections.length} section(s)`,
      { imageryLevel: design.imageryLevel, images: plan.total },
    );
  }

  private buildPrompt(ctx: GenerationContext): string {
    const { settings, brandName } = ctx;
    const fontNames = FONT_PAIRS.map((f) => `${f.heading} + ${f.body}`).join(
      '; ',
    );

    return [
      'Choose a cohesive, modern visual identity for this website. Pick the',
      'combination that best fits the brand and would feel distinctive — not a',
      'generic default. Make confident, opinionated choices.',
      '',
      `Brand name: ${brandName}`,
      `Website type: ${settings.websiteType}`,
      `Subject: ${settings.subject}`,
      `Brief: ${settings.brief || '(none provided)'}`,
      '',
      'Choose ONLY from these options for each field:',
      `- fontPairName (a heading+body pairing): ${fontNames}`,
      `- tone (overall mood / neutral palette): ${TONES.join(', ')}`,
      `- heroLayout: ${HERO_LAYOUTS.join(', ')}`,
      `- headerStyle: ${HEADER_STYLES.join(', ')}`,
      `- cardStyle: ${CARD_STYLES.join(', ')}`,
      `- shape (corner roundness): ${SHAPES.join(', ')}`,
      `- buttonShape: ${BUTTON_SHAPES.join(', ')}`,
      `- density (whitespace): ${DENSITIES.join(', ')}`,
      `- imageryLevel (how image-heavy the site feels): ${IMAGERY_LEVELS.join(', ')}`,
      '- uppercaseHeadings: true or false (editorial uppercase section titles)',
      '- alternateSections: true or false (alternating background bands)',
      '- maxWidth: an integer 1000–1400 (content width in px)',
      '- rationale: one short sentence on the aesthetic you chose',
      '',
      'For fontPairName, copy one entry EXACTLY as written above (e.g. "Sora + Inter").',
      'Make choices internally consistent (e.g. a luxury restaurant might use a',
      'serif heading, warm tone, spacious density; a tech startup a geometric',
      'sans, cool tone, rounded shapes).',
      '',
      'Return ONLY this JSON object:',
      '{ "fontPairName": string, "tone": string, "heroLayout": string,',
      '  "headerStyle": string, "cardStyle": string, "shape": string,',
      '  "buttonShape": string, "density": string, "imageryLevel": string,',
      '  "uppercaseHeadings": boolean, "alternateSections": boolean,',
      '  "maxWidth": number, "rationale": string }',
    ].join('\n');
  }
}

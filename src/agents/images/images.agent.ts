import { Injectable } from '@nestjs/common';
import { AgentKey, AssetType } from '../../common/enums/generation.enums';
import { ImageSource } from '../../common/enums/image-source.enum';
import type { ImageOrientation } from '../../images/image.types';
import { ImagesService } from '../../images/images.service';
import { ImageGenService } from '../../imagegen/imagegen.service';
import { slugify } from '../../common/utils/slugify';
import { withRetry } from '../../common/utils/retry';
import { addFile, byteFile } from '../agent.types';
import type { Agent, GenerationContext, StepReporter } from '../agent.types';
import { PathConventions } from '../code/path-conventions';
import type {
  ImagePlanEntry,
  ImageRef,
  SectionContent,
  SectionType,
  SiteImages,
} from '../models';

/**
 * Ceiling on the total bytes of bundled site imagery. The finished site is
 * zipped and delivered over Telegram's Bot API, which rejects documents larger
 * than 50 MB with a 413. Images are the only heavy, incompressible payload, so
 * we cap their combined size well under that (leaving headroom for HTML/CSS/JS,
 * the logo, and zip overhead). Once the budget is exhausted the agent stops
 * bundling further images and the affected sections render image-free.
 */
const IMAGE_BYTE_BUDGET = 42 * 1024 * 1024;

const SECTION_IMAGE_HINT: Partial<
  Record<SectionType, { modifier: string; orientation: ImageOrientation }>
> = {
  hero: { modifier: '', orientation: 'landscape' },
  about: { modifier: 'team workspace', orientation: 'landscape' },
  gallery: { modifier: '', orientation: 'squarish' },
  portfolio: { modifier: 'project', orientation: 'landscape' },
  team: { modifier: 'professional portrait', orientation: 'portrait' },
  menu: { modifier: 'gourmet dish', orientation: 'squarish' },
  blogList: { modifier: '', orientation: 'landscape' },
};

/** Per-section scene description used to compose an AI image-generation prompt.
 *  Keeps generated photos on-topic and visually appropriate for the section. */
const SECTION_SCENE: Partial<Record<SectionType, string>> = {
  hero: 'a striking, wide hero banner photograph that captures the essence of',
  about: 'a warm, candid photograph of a team or workspace related to',
  gallery: 'an eye-catching showcase photograph related to',
  portfolio: 'a polished photograph of a finished project related to',
  team: 'a friendly professional headshot-style portrait for',
  menu: 'an appetizing, well-lit food photograph for',
  blogList: 'an editorial article cover photograph related to',
  services: 'a clean, professional photograph illustrating services for',
  features: 'a modern photograph illustrating a key feature of',
};

/**
 * Agent B — supplies the section imagery. Two interchangeable sources, chosen
 * by the user via `settings.imageSource`:
 *   • stock — derives keywords and fetches photos from the configured stock
 *     provider (Unsplash/Pexels/mock);
 *   • ai    — generates bespoke photos with the configured image model
 *     (OpenAI/Azure/mock) from per-section prompts.
 * It fulfills the per-section plan the Design agent produced (`ctx.imagePlan`):
 * the design decides where images go and how many — there is no user-supplied
 * image count. It writes the images into the asset tree and records the result
 * on the context.
 */
@Injectable()
export class ImagesAgent implements Agent {
  readonly key = AgentKey.IMAGES;
  readonly title = 'Images';

  /** Bundled image bytes committed so far this run (see IMAGE_BYTE_BUDGET). */
  private bytesUsed = 0;
  /** True once the byte budget was reached and some imagery was skipped. */
  private budgetHit = false;

  constructor(
    private readonly images: ImagesService,
    private readonly imagegen: ImageGenService,
  ) {}

  /** Whether an image of `size` bytes still fits within the byte budget. When
   *  it doesn't, flag the run so the section falls back to image-free. */
  private fits(size: number): boolean {
    if (this.bytesUsed + size <= IMAGE_BYTE_BUDGET) return true;
    this.budgetHit = true;
    return false;
  }

  /** Warn that imagery was capped to keep the downloadable zip under Telegram's
   *  50 MB limit — the site is complete, just with fewer bundled photos. */
  private reportBudget(report: StepReporter): void {
    const mb = Math.round(IMAGE_BYTE_BUDGET / (1024 * 1024));
    report.warn(
      `Image payload reached the ${mb} MB bundle cap; remaining sections ` +
        `render without photos so the download stays under Telegram's limit`,
    );
  }

  async run(ctx: GenerationContext, report: StepReporter): Promise<void> {
    if (!ctx.structure) throw new Error('images agent requires a structure');

    const result: SiteImages = { bySection: {}, all: [] };
    ctx.images = result;
    // Running total of bundled image bytes, enforced against IMAGE_BYTE_BUDGET
    // so the delivered zip stays under Telegram's 50 MB document limit.
    this.bytesUsed = 0;
    this.budgetHit = false;

    if (!ctx.imagePlan || ctx.imagePlan.total <= 0) {
      report.progress('Design calls for no imagery — skipping image fetch');
      return;
    }

    if (ctx.settings.imageSource === ImageSource.AI) {
      await this.runAi(ctx, report, result);
    } else {
      await this.runStock(ctx, report, result);
    }
  }

  /** The content cards rendered in a section, used to drive per-card imagery. */
  private cardsOf(ctx: GenerationContext, sectionKey: string): SectionContent {
    for (const page of ctx.content?.pages ?? []) {
      const s = page.sections.find((sec) => sec.key === sectionKey);
      if (s) return s;
    }
    return { key: sectionKey, type: 'features', heading: '' };
  }

  /**
   * One fetch request per image a section needs. For `perCard` sections this is
   * exactly one request per content card — each carrying the card's own title so
   * the image is relevant to that specific card — guaranteeing the grid is fully
   * and evenly populated. For other roles it is `plan.count` section-level
   * requests. The card-aware `detail` is woven into both the stock query and the
   * AI prompt so every image stays on-topic.
   */
  private requestsFor(
    ctx: GenerationContext,
    plan: ImagePlanEntry,
  ): { alt: string; detail?: string }[] {
    if (plan.role === 'perCard') {
      const items = this.cardsOf(ctx, plan.sectionKey).items ?? [];
      if (items.length) {
        return items.map((it) => ({
          alt: `${ctx.settings.subject} — ${it.title}`,
          detail: it.title,
        }));
      }
    }
    const alt = this.altText(ctx, plan.type);
    return Array.from({ length: plan.count }, () => ({ alt }));
  }

  // ---- AI generation --------------------------------------------------------

  private async runAi(
    ctx: GenerationContext,
    report: StepReporter,
    result: SiteImages,
  ): Promise<void> {
    const paths = new PathConventions(ctx.settings.outputType);
    const plans = ctx.imagePlan!.sections;
    let generated = 0;
    let usedReal = false;

    for (const plan of plans) {
      const hint = this.hintFor(plan.type);
      const requests = this.requestsFor(ctx, plan);
      const refs: ImageRef[] = [];

      for (let i = 0; i < requests.length; i++) {
        const req = requests[i];
        const prompt = this.buildPrompt(ctx, plan.type, i, req.detail);
        try {
          const img = await withRetry(
            () =>
              this.imagegen.generate({
                prompt,
                purpose: 'photo',
                orientation: hint.orientation,
                label: ctx.settings.subject,
                seed: `${plan.sectionKey}-${i}`,
                brandName: ctx.brandName,
                primaryColor: ctx.settings.primaryColor,
                accentColor: ctx.settings.accentColor,
              }),
            { retries: 1 },
          );

          // Respect the byte budget so the delivered zip stays under 50 MB.
          if (!this.fits(img.data.byteLength)) break;

          const fileName = `${slugify(plan.sectionKey)}-${refs.length + 1}.${img.ext}`;
          const filePath = paths.imageFile(fileName);
          addFile(
            ctx,
            byteFile(filePath, img.data, AssetType.IMAGE, {
              provider: this.imagegen.providerName,
              generated: img.generated,
              contentType: img.contentType,
              refUrl: paths.imageRef(fileName),
            }),
          );
          this.bytesUsed += img.data.byteLength;
          const ref: ImageRef = {
            src: paths.imageRef(fileName),
            alt: req.alt,
            // AI images need no third-party attribution.
            provider: this.imagegen.providerName,
          };
          refs.push(ref);
          result.all.push(ref);
          generated++;
          if (img.generated) usedReal = true;
        } catch (err) {
          report.warn(
            `Image generation failed for "${plan.sectionKey}" (${(err as Error).message})`,
          );
        }
      }
      // A per-card grid must be all-or-nothing: if any card's image failed,
      // drop the section's images so the renderer falls back to a uniform,
      // image-free grid rather than a ragged one.
      this.commitSection(ctx, result, plan, refs, requests.length);
    }

    if (usedReal) ctx.usedRealProviders = true;
    if (this.budgetHit) this.reportBudget(report);
    report.progress(
      `Generated ${generated} image(s) via ${this.imagegen.providerName}`,
      { images: generated, provider: this.imagegen.providerName, source: 'ai' },
    );
  }

  /** Compose a photographic prompt for a section, on-topic with the brief. When
   *  a per-card `detail` (the card's title) is given, the image is steered to
   *  that specific card so each one is individually relevant. */
  private buildPrompt(
    ctx: GenerationContext,
    type: SectionType,
    index: number,
    detail?: string,
  ): string {
    const { subject, brief, websiteType } = ctx.settings;
    const scene =
      SECTION_SCENE[type] ??
      'a high-quality, professional photograph related to';
    const focus = detail ? ` specifically depicting "${detail}".` : '';
    const variation =
      !detail && index > 0
        ? ` Alternative angle or composition #${index + 1}.`
        : '';
    return [
      `${scene} ${subject},`,
      `for a ${websiteType} website.${focus}`,
      brief ? `Context: ${brief}.` : '',
      'Photorealistic, natural lighting, high detail, professional composition,',
      'no text, no watermarks, no logos.',
      variation,
    ]
      .filter(Boolean)
      .join(' ')
      .trim();
  }

  private altText(ctx: GenerationContext, type: SectionType): string {
    const hint = SECTION_IMAGE_HINT[type]?.modifier;
    return [ctx.settings.subject, hint].filter(Boolean).join(' ');
  }

  // ---- stock fetch ----------------------------------------------------------

  private async runStock(
    ctx: GenerationContext,
    report: StepReporter,
    result: SiteImages,
  ): Promise<void> {
    const paths = new PathConventions(ctx.settings.outputType);
    const plans = ctx.imagePlan!.sections;
    const seenUrls = new Set<string>();
    let fetched = 0;

    for (const plan of plans) {
      const hint = this.hintFor(plan.type);
      const requests = this.requestsFor(ctx, plan);
      const refs: ImageRef[] = [];

      // Per-card sections fetch one relevant image per card (each with its own
      // card-specific query); other roles fetch the section's images in a
      // single batch. Either way the section is committed all-or-nothing.
      for (const req of requests) {
        const query = this.stockQuery(ctx, hint.modifier, req.detail);
        try {
          const results = await this.images.search({
            query,
            count: 5,
            orientation: hint.orientation,
          });
          for (const r of results) {
            if (r.url && seenUrls.has(r.url)) continue;
            if (r.url) seenUrls.add(r.url);

            const bytes = await this.images.fetchBytes(r);
            // Respect the byte budget so the delivered zip stays under 50 MB.
            // Skip this candidate (try the next result) if it would overflow.
            if (!this.fits(bytes.data.byteLength)) continue;
            const fileName = `${slugify(plan.sectionKey)}-${refs.length + 1}.${bytes.ext}`;
            const filePath = paths.imageFile(fileName);
            addFile(
              ctx,
              byteFile(filePath, bytes.data, AssetType.IMAGE, {
                provider: r.provider,
                author: r.author,
                sourceUrl: r.sourceUrl,
                alt: req.alt || r.alt,
                refUrl: paths.imageRef(fileName),
              }),
            );
            this.bytesUsed += bytes.data.byteLength;
            const ref: ImageRef = {
              src: paths.imageRef(fileName),
              alt: req.alt || r.alt,
              provider: r.provider,
              author: r.author,
              sourceUrl: r.sourceUrl,
            };
            refs.push(ref);
            result.all.push(ref);
            fetched++;
            break; // one image satisfies this request
          }
        } catch (err) {
          report.warn(
            `Image fetch failed for "${query}" (${(err as Error).message})`,
          );
        }
      }
      this.commitSection(ctx, result, plan, refs, requests.length);
    }

    if (this.images.providerName !== 'mock' && fetched > 0) {
      ctx.usedRealProviders = true;
    }
    if (this.budgetHit) this.reportBudget(report);
    report.progress(
      `Fetched ${fetched} image(s) via ${this.images.providerName}`,
      {
        images: fetched,
        provider: this.images.providerName,
        source: 'stock',
      },
    );
  }

  // ---- shared ---------------------------------------------------------------

  /**
   * Build a stock-photo search query from the keywords Agent K extracted,
   * plus the section's scene modifier. Falls back to the raw subject when no
   * keywords are available (e.g. extraction yielded nothing).
   *
   * Each keyword is already a concise, self-contained search phrase (Agent K
   * produces "modern office", "team collaboration", …), so we use the single
   * most salient one as the query base rather than concatenating several —
   * stock-provider relevance drops sharply as terms pile up.
   */
  private stockQuery(
    ctx: GenerationContext,
    modifier: string,
    detail?: string,
  ): string {
    // A per-card detail (the card's title) is the most specific signal, so it
    // leads the query; the section modifier and subject keywords ground it.
    if (detail) {
      return [detail, modifier, ctx.settings.subject]
        .filter(Boolean)
        .join(' ')
        .trim();
    }
    const base = ctx.keywords?.length ? ctx.keywords[0] : ctx.settings.subject;
    return [base, modifier].filter(Boolean).join(' ').trim();
  }

  /**
   * Record a section's fetched images — but only if the section got a *complete*
   * set. A per-card grid with a missing image would render ragged (some cards
   * with a photo, some without), so if fewer images came back than requested we
   * drop the section's imagery entirely and let the renderer fall back to a
   * uniform, image-free grid. Non-perCard roles keep whatever they fetched.
   */
  private commitSection(
    ctx: GenerationContext,
    result: SiteImages,
    plan: ImagePlanEntry,
    refs: ImageRef[],
    expected: number,
  ): void {
    if (plan.role === 'perCard' && refs.length < expected) {
      // Drop the incomplete set: remove refs from the global list AND their
      // written files from the bundle so they don't bloat the zip while going
      // unreferenced. Their bytes are freed back into the budget too.
      for (const ref of refs) {
        const idx = result.all.indexOf(ref);
        if (idx >= 0) result.all.splice(idx, 1);
        this.dropFile(ctx, ref.src);
      }
      return;
    }
    if (refs.length) result.bySection[plan.sectionKey] = refs;
  }

  /** Remove a previously-added image file from the bundle by its ref URL and
   *  refund its bytes to the budget. Used when a section is dropped whole. */
  private dropFile(ctx: GenerationContext, refUrl: string): void {
    const idx = ctx.files.findIndex(
      (f) => f.assetType === AssetType.IMAGE && f.meta?.['refUrl'] === refUrl,
    );
    if (idx < 0) return;
    const [removed] = ctx.files.splice(idx, 1);
    this.bytesUsed -= removed.bytes?.byteLength ?? 0;
  }

  private hintFor(type: SectionType): {
    modifier: string;
    orientation: ImageOrientation;
  } {
    return (
      SECTION_IMAGE_HINT[type] ?? { modifier: '', orientation: 'landscape' }
    );
  }
}

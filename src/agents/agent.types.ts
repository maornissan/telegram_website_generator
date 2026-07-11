import type { AgentKey } from '../common/enums/generation.enums';
import { AssetType } from '../common/enums/generation.enums';
import type { WebsiteSettings } from '../common/interfaces/website-settings.interface';
import type {
  DesignSystem,
  ImagePlan,
  LogoArtifact,
  SiteContent,
  SiteImages,
  SiteStructure,
  WebsiteDesignDoc,
} from './models';

/** A file produced by an agent, held in memory until the assembly agent
 *  flushes the whole set to disk. Exactly one of text/bytes is set. */
export interface GeneratedFile {
  path: string; // relative to site root
  text?: string;
  bytes?: Buffer;
  assetType: AssetType;
  meta?: Record<string, unknown>;
}

/** Mutable bag passed between agents by the orchestrator. */
export interface GenerationContext {
  jobId: string;
  settings: WebsiteSettings;
  brandName: string;
  outputDir: string;
  structure?: SiteStructure;
  /** The site's randomized visual identity (fonts, palette, layout variants).
   *  Set by the Design agent; consumed by the code strategies' stylesheet. */
  design?: DesignSystem;
  /** The rich, token-driven design document derived from `design` + brand
   *  colours. The Tailwind renderer interprets this into an inline
   *  tailwind.config and utility-class markup. Set by the Design agent. */
  designDoc?: WebsiteDesignDoc;
  /** Which sections get imagery and how many — decided by the Design agent
   *  (not the user). The Images agent fulfills exactly this. */
  imagePlan?: ImagePlan;
  content?: SiteContent;
  /** Search-worthy keywords derived from the subject/brief, ordered by salience.
   *  Used to build stock-image queries. */
  keywords?: string[];
  images?: SiteImages;
  logo?: LogoArtifact;
  files: GeneratedFile[];
  warnings: string[];
  /** True if any agent actually used a real (non-mock) provider. */
  usedRealProviders: boolean;
}

/** Lets an agent stream human-readable progress + structured metadata. */
export interface StepReporter {
  progress(message: string, metadata?: Record<string, unknown>): void;
  warn(message: string): void;
}

export interface Agent {
  readonly key: AgentKey;
  readonly title: string;
  run(ctx: GenerationContext, report: StepReporter): Promise<void>;
}

export const addFile = (
  ctx: GenerationContext,
  file: GeneratedFile,
): GeneratedFile => {
  ctx.files.push(file);
  return file;
};

export const textFile = (
  path: string,
  text: string,
  assetType: AssetType,
  meta?: Record<string, unknown>,
): GeneratedFile => ({ path, text, assetType, meta });

export const byteFile = (
  path: string,
  bytes: Buffer,
  assetType: AssetType,
  meta?: Record<string, unknown>,
): GeneratedFile => ({ path, bytes, assetType, meta });

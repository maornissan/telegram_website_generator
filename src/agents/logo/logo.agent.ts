import { Injectable } from '@nestjs/common';
import { AgentKey, AssetType } from '../../common/enums/generation.enums';
import { ImageGenService } from '../../imagegen/imagegen.service';
import { addFile, byteFile } from '../agent.types';
import type { Agent, GenerationContext, StepReporter } from '../agent.types';
import { PathConventions } from '../code/path-conventions';

/**
 * Agent F — generates the brand logo via AI image generation, using the
 * subject, brief, type, and brand palette. Always yields a usable logo (the
 * provider falls back to an SVG wordmark on any failure).
 */
@Injectable()
export class LogoAgent implements Agent {
  readonly key = AgentKey.LOGO;
  readonly title = 'Logo';

  constructor(private readonly imagegen: ImageGenService) {}

  async run(ctx: GenerationContext, report: StepReporter): Promise<void> {
    const { settings, brandName } = ctx;
    const paths = new PathConventions(settings.outputType);

    const prompt = [
      `A clean, modern, minimalist vector logo for "${brandName}",`,
      `a ${settings.websiteType} about ${settings.subject}.`,
      settings.brief ? `Context: ${settings.brief}.` : '',
      'Flat design, simple geometric mark, memorable, high contrast,',
      `brand colors ${settings.primaryColor} and ${settings.accentColor},`,
      'centered on a plain background, no text artifacts, suitable as a website logo.',
    ]
      .filter(Boolean)
      .join(' ');

    const img = await this.imagegen.generate({
      prompt,
      purpose: 'logo',
      size: 1024,
      brandName,
      primaryColor: settings.primaryColor,
      accentColor: settings.accentColor,
    });

    const fileName = `logo.${img.ext}`;
    const filePath = paths.logoFile(fileName);
    addFile(
      ctx,
      byteFile(filePath, img.data, AssetType.LOGO, {
        provider: this.imagegen.providerName,
        contentType: img.contentType,
      }),
    );

    const generated = img.generated;
    ctx.logo = {
      refUrl: paths.logoRef(fileName),
      filePath,
      ext: img.ext,
      generated,
    };
    if (generated) ctx.usedRealProviders = true;

    report.progress(
      `Logo created via ${this.imagegen.providerName} (${img.ext.toUpperCase()})`,
      { provider: this.imagegen.providerName, ext: img.ext },
    );
  }
}

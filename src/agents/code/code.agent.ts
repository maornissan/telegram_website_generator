import { Injectable } from '@nestjs/common';
import { AgentKey, AssetType } from '../../common/enums/generation.enums';
import type { Agent, GenerationContext, StepReporter } from '../agent.types';
import { createCodeStrategy } from './strategies/strategy.factory';

/**
 * Agent D — writes the actual page code for every page, delegating to the
 * render strategy chosen from the per-generation output type (static vs Next.js).
 */
@Injectable()
export class CodeAgent implements Agent {
  readonly key = AgentKey.CODE;
  readonly title = 'Code';

  run(ctx: GenerationContext, report: StepReporter): Promise<void> {
    if (!ctx.content) throw new Error('code agent requires content');

    const strategy = createCodeStrategy(ctx.settings.outputType);
    const files = strategy.build(ctx);
    ctx.files.push(...files);

    const pages = files.filter((f) => f.assetType === AssetType.PAGE).length;
    report.progress(
      `Wrote ${pages} page file(s) + assets (${ctx.settings.outputType})`,
      {
        pageFiles: pages,
        totalFiles: files.length,
        target: ctx.settings.outputType,
      },
    );
    return Promise.resolve();
  }
}

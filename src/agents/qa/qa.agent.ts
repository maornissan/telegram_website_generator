import { Injectable } from '@nestjs/common';
import { access, mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { AgentKey } from '../../common/enums/generation.enums';
import { OutputType } from '../../common/enums/output-type.enum';
import type { Agent, GenerationContext, StepReporter } from '../agent.types';

async function exists(p: string): Promise<boolean> {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

/**
 * Agent G — validates the assembled site on disk: every expected file is
 * present, the home page exists, and referenced images resolve. Missing files
 * are self-healed by re-writing them from the in-memory set (a bounded re-run);
 * unresolved issues are recorded as warnings.
 */
@Injectable()
export class QaAgent implements Agent {
  readonly key = AgentKey.QA;
  readonly title = 'QA';

  async run(ctx: GenerationContext, report: StepReporter): Promise<void> {
    let healed = 0;

    for (const file of ctx.files) {
      const full = join(ctx.outputDir, file.path);
      if (await exists(full)) continue;
      await mkdir(dirname(full), { recursive: true });
      if (file.bytes) await writeFile(full, file.bytes);
      else await writeFile(full, file.text ?? '', 'utf8');
      healed++;
    }
    if (healed) report.warn(`Re-generated ${healed} missing file(s)`);

    // Home page must exist.
    const homePath =
      ctx.settings.outputType === OutputType.NEXTJS
        ? 'app/page.tsx'
        : 'index.html';
    if (!(await exists(join(ctx.outputDir, homePath)))) {
      ctx.warnings.push('home page is missing');
      report.warn('home page is missing');
    }

    // Referenced images must resolve.
    let brokenImages = 0;
    for (const ref of ctx.images?.all ?? []) {
      const rel = ref.src.startsWith('/') ? `public${ref.src}` : ref.src;
      if (!(await exists(join(ctx.outputDir, rel)))) brokenImages++;
    }
    if (brokenImages) {
      ctx.warnings.push(`${brokenImages} referenced image(s) missing`);
      report.warn(`${brokenImages} referenced image(s) missing`);
    }

    const pageFiles = ctx.content?.pages.length ?? 0;
    report.progress(
      `Validated ${ctx.files.length} files across ${pageFiles} page(s); healed ${healed}, ${ctx.warnings.length} warning(s)`,
      { files: ctx.files.length, healed, warnings: ctx.warnings.length },
    );
  }
}

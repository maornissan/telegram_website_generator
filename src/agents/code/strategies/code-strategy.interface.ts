import type { OutputType } from '../../../common/enums/output-type.enum';
import type { GeneratedFile, GenerationContext } from '../../agent.types';

/** Renders a GenerationContext into a set of code files for a target. */
export interface CodeStrategy {
  readonly outputType: OutputType;
  build(ctx: GenerationContext): GeneratedFile[];
}

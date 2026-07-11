import { OutputType } from '../../../common/enums/output-type.enum';
import type { CodeStrategy } from './code-strategy.interface';
import { NextjsSiteStrategy } from './nextjs-site.strategy';
import { StaticSiteStrategy } from './static-site.strategy';

export function createCodeStrategy(outputType: OutputType): CodeStrategy {
  return outputType === OutputType.NEXTJS
    ? new NextjsSiteStrategy()
    : new StaticSiteStrategy();
}

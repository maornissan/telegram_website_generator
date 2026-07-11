import { Module } from '@nestjs/common';
import { AssemblyAgent } from './assembly/assembly.agent';
import { CodeAgent } from './code/code.agent';
import { ContentAgent } from './content/content.agent';
import { DesignAgent } from './design/design.agent';
import { ImagesAgent } from './images/images.agent';
import { KeywordsAgent } from './keywords/keywords.agent';
import { LogoAgent } from './logo/logo.agent';
import { OrchestratorService } from './orchestrator.service';
import { QaAgent } from './qa/qa.agent';
import { SeoAgent } from './seo/seo.agent';
import { StructureAgent } from './structure/structure.agent';

/**
 * The agent pipeline. Depends on the globally-provided LLM, Images, and
 * ImageGen services. Exposes only the orchestrator to the rest of the app.
 */
@Module({
  providers: [
    StructureAgent,
    ContentAgent,
    DesignAgent,
    LogoAgent,
    KeywordsAgent,
    ImagesAgent,
    CodeAgent,
    SeoAgent,
    AssemblyAgent,
    QaAgent,
    OrchestratorService,
  ],
  exports: [OrchestratorService],
})
export class AgentsModule {}

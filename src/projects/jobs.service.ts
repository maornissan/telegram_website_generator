import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GenerationStatus } from '../common/enums/generation.enums';
import { GenerationJob } from './entities/generation-job.entity';
import { WebsiteProject } from './entities/website-project.entity';

/** Thin persistence helper for generation jobs and their nested steps/assets
 *  (saved via cascade). */
@Injectable()
export class JobsService {
  constructor(
    @InjectRepository(GenerationJob)
    private readonly jobs: Repository<GenerationJob>,
  ) {}

  createQueued(project: WebsiteProject): Promise<GenerationJob> {
    const job = this.jobs.create({
      project,
      status: GenerationStatus.QUEUED,
      steps: [],
      assets: [],
    });
    return this.jobs.save(job);
  }

  save(job: GenerationJob): Promise<GenerationJob> {
    return this.jobs.save(job);
  }

  findById(id: string): Promise<GenerationJob | null> {
    return this.jobs.findOne({
      where: { id },
      relations: { steps: true, assets: true, project: true },
    });
  }

  findRecentForChat(ownerChatId: string, take = 5): Promise<GenerationJob[]> {
    return this.jobs.find({
      where: { project: { ownerChatId } },
      relations: { project: true },
      order: { createdAt: 'DESC' },
      take,
    });
  }
}

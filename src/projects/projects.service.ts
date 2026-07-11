import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PAGE_COUNT_MAX, PAGE_COUNT_MIN } from '../common/constants';
import { OutputType } from '../common/enums/output-type.enum';
import type { WebsiteSettings } from '../common/interfaces/website-settings.interface';
import { languageForCountry } from '../common/utils/country-language';
import { slugify } from '../common/utils/slugify';
import { ProjectSettings } from './entities/project-settings.entity';
import { WebsiteProject } from './entities/website-project.entity';
import type { SettingsPatch, SettingsValidation } from './settings.dto';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(WebsiteProject)
    private readonly projects: Repository<WebsiteProject>,
    @InjectRepository(ProjectSettings)
    private readonly settingsRepo: Repository<ProjectSettings>,
  ) {}

  async getActive(ownerChatId: string): Promise<WebsiteProject | null> {
    return this.projects.findOne({
      where: { ownerChatId, active: true },
      order: { createdAt: 'DESC' },
    });
  }

  async getOrCreateActive(
    ownerChatId: string,
    ownerUserId?: string,
  ): Promise<WebsiteProject> {
    const existing = await this.getActive(ownerChatId);
    if (existing) return existing;
    const project = this.projects.create({
      ownerChatId,
      ownerUserId: ownerUserId ?? null,
      active: true,
      settings: this.settingsRepo.create({}),
    });
    return this.projects.save(project);
  }

  /** Archive the current draft and start a fresh one. */
  async startOver(
    ownerChatId: string,
    ownerUserId?: string,
  ): Promise<WebsiteProject> {
    await this.projects.update(
      { ownerChatId, active: true },
      { active: false },
    );
    return this.getOrCreateActive(ownerChatId, ownerUserId);
  }

  async findById(id: string): Promise<WebsiteProject | null> {
    return this.projects.findOne({ where: { id } });
  }

  async patchSettings(
    project: WebsiteProject,
    patch: SettingsPatch,
  ): Promise<WebsiteProject> {
    const s = project.settings;

    if (patch.subject !== undefined) {
      s.subject = patch.subject.trim().slice(0, 200) || null;
      project.slug = s.subject ? slugify(s.subject) : project.slug;
    }
    if (patch.brandName !== undefined) {
      s.brandName = patch.brandName.trim().slice(0, 80) || null;
    }
    if (patch.brief !== undefined) s.brief = patch.brief.trim() || null;
    if (patch.pageCount !== undefined) {
      s.pageCount = this.clamp(patch.pageCount, PAGE_COUNT_MIN, PAGE_COUNT_MAX);
    }
    if (patch.country !== undefined) {
      s.country = patch.country.trim() || null;
      const lang = languageForCountry(s.country);
      s.languageCode = lang.code;
      s.languageName = lang.name;
      s.direction = lang.direction;
    }
    if (patch.imageSource !== undefined) s.imageSource = patch.imageSource;
    if (patch.websiteType !== undefined) s.websiteType = patch.websiteType;
    if (patch.outputType !== undefined) s.outputType = patch.outputType;
    if (patch.primaryColor !== undefined) s.primaryColor = patch.primaryColor;
    if (patch.accentColor !== undefined) s.accentColor = patch.accentColor;

    await this.settingsRepo.save(s);
    return this.projects.save(project);
  }

  validate(project: WebsiteProject): SettingsValidation {
    const s = project.settings;
    const missing: string[] = [];
    if (!s.subject) missing.push('subject');
    if (!s.websiteType) missing.push('website type');
    if (!s.country) missing.push('country');
    if (!s.pageCount || s.pageCount < PAGE_COUNT_MIN) missing.push('pages');
    return { ready: missing.length === 0, missing };
  }

  /** Map a ready project to the immutable settings snapshot for the pipeline. */
  toWebsiteSettings(project: WebsiteProject): WebsiteSettings {
    const s = project.settings;
    return {
      subject: s.subject ?? 'Untitled',
      brandName: s.brandName ?? '',
      brief: s.brief ?? '',
      pageCount: s.pageCount,
      country: s.country ?? 'United States',
      languageCode: s.languageCode,
      languageName: s.languageName,
      direction: s.direction,
      imageSource: s.imageSource,
      websiteType: s.websiteType!,
      outputType: s.outputType ?? OutputType.STATIC,
      primaryColor: s.primaryColor,
      accentColor: s.accentColor,
    };
  }

  private clamp(n: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, Math.round(n)));
  }
}

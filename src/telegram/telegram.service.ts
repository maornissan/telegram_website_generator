import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { basename } from 'node:path';
import { Context, Telegraf } from 'telegraf';
import type { InlineKeyboardMarkup } from 'telegraf/types';
import { BRAND_PALETTES } from '../common/constants';
import { SITE_PRESETS } from '../common/presets';
import { ImageSource } from '../common/enums/image-source.enum';
import { OutputType } from '../common/enums/output-type.enum';
import { WebsiteType } from '../common/enums/website-type.enum';
import { slugify } from '../common/utils/slugify';
import { zipDirectory } from '../common/utils/zip.util';
import type { AppConfig } from '../config/configuration';
import { GenerationService } from '../generation/generation.service';
import type { GenerationSummary } from '../generation/generation.types';
import { progressText } from './telegram.view';
import { ProjectsService } from '../projects/projects.service';
import type { SettingsPatch } from '../projects/settings.dto';
import { ProgressEditor } from './progress-editor';
import { SessionStore } from './telegram.session';
import {
  cancelKeyboard,
  countryKeyboard,
  doneKeyboard,
  imageSourceKeyboard,
  mainMenuKeyboard,
  outputTypeKeyboard,
  pagesKeyboard,
  paletteKeyboard,
  presetKeyboard,
  settingsKeyboard,
  websiteTypeKeyboard,
} from './telegram.keyboards';
import {
  esc,
  helpText,
  menuText,
  settingsText,
  summaryText,
  welcomeText,
} from './telegram.view';

type Extra = { parse_mode: 'HTML'; reply_markup?: InlineKeyboardMarkup };

/** Telegram Bot API hard limit for uploaded documents (50 MB). */
const TELEGRAM_DOCUMENT_LIMIT = 50 * 1024 * 1024;

@Injectable()
export class TelegramService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TelegramService.name);
  private bot?: Telegraf;
  private readonly generating = new Set<string>();

  constructor(
    private readonly config: ConfigService<AppConfig, true>,
    private readonly projects: ProjectsService,
    private readonly generation: GenerationService,
    private readonly sessions: SessionStore,
  ) {}

  async onModuleInit(): Promise<void> {
    const tg = this.config.get('telegram', { infer: true });
    if (!tg.enabled) {
      this.logger.warn(
        'TELEGRAM_BOT_TOKEN not set — bot is disabled. The app runs, but no bot is launched.',
      );
      return;
    }

    this.bot = new Telegraf(tg.botToken);
    this.registerHandlers(this.bot);
    this.bot.catch((err, ctx) =>
      this.logger.error(`bot error on ${ctx.updateType}: ${String(err)}`),
    );

    await this.bot.telegram
      .setMyCommands([
        { command: 'start', description: 'Welcome & main menu' },
        { command: 'settings', description: 'Configure your website' },
        { command: 'create', description: 'Generate the website' },
        { command: 'help', description: 'How this works' },
      ])
      .catch(() => undefined);

    this.bot
      .launch()
      .catch((err) => this.logger.error(`bot launch failed: ${String(err)}`));
    this.logger.log('Telegram bot launched.');
  }

  onModuleDestroy(): void {
    this.bot?.stop('SIGTERM');
  }

  // ---- handler registration -------------------------------------------------

  private registerHandlers(bot: Telegraf): void {
    bot.start(async (ctx) => {
      const chatId = this.chatId(ctx);
      await this.projects.getOrCreateActive(
        chatId,
        String(ctx.from?.id ?? chatId),
      );
      const { ready } = await this.validateChat(chatId);
      await ctx.reply(welcomeText(), this.extra(mainMenuKeyboard(ready)));
    });

    bot.help(async (ctx) => ctx.reply(helpText(), this.extra(doneKeyboard())));
    bot.command('settings', (ctx) => this.replySettings(ctx));
    bot.command('create', (ctx) => this.runCreate(ctx));

    bot.action('menu', (ctx) => this.editMenu(ctx));
    bot.action('settings', (ctx) => this.editSettings(ctx));
    bot.action('help', async (ctx) => {
      await ctx.answerCbQuery();
      await this.edit(ctx, helpText(), doneKeyboard());
    });

    bot.action('startover', async (ctx) => {
      await ctx.answerCbQuery('Started a fresh project');
      this.sessions.clear(this.chatId(ctx));
      await this.projects.startOver(
        this.chatId(ctx),
        String(ctx.from?.id ?? ''),
      );
      await this.editMenu(ctx);
    });

    // Open edit sub-menus.
    bot.action('edit:preset', (ctx) =>
      this.openSub(
        ctx,
        'Pick a preset to start from — it fills in the subject, brief, type ' +
          'and theme for you. You’ll just add your brand name.',
        presetKeyboard(),
      ),
    );
    bot.action('edit:type', (ctx) =>
      this.openSub(ctx, 'Pick a website type:', websiteTypeKeyboard()),
    );
    bot.action('edit:output', (ctx) =>
      this.openSub(ctx, 'Choose the output format:', outputTypeKeyboard()),
    );
    bot.action('edit:pages', (ctx) =>
      this.openSub(ctx, 'How many content pages?', pagesKeyboard()),
    );
    bot.action('edit:imagesource', (ctx) =>
      this.openSub(
        ctx,
        'Where should images come from? The design decides how many ' +
          'images to use and where to place them.',
        imageSourceKeyboard(),
      ),
    );
    bot.action('edit:palette', (ctx) =>
      this.openSub(ctx, 'Pick a colour theme:', paletteKeyboard()),
    );
    bot.action('edit:country', (ctx) =>
      this.openSub(
        ctx,
        'Select a country (sets the language):',
        countryKeyboard(),
      ),
    );

    // Free-text prompts.
    bot.action('edit:subject', (ctx) =>
      this.askText(
        ctx,
        'subject',
        '📝 Send the <b>subject</b> of your website\n(e.g. “artisan coffee roastery in Portland”).',
      ),
    );
    bot.action('edit:brand', (ctx) =>
      this.askText(
        ctx,
        'brandName',
        '🏷 Send the <b>company / brand name</b> to show in the logo and copy\n(or send “auto” to derive it from the subject).',
      ),
    );
    bot.action('edit:brief', (ctx) =>
      this.askText(
        ctx,
        'brief',
        '🧾 Send a short <b>brief</b> — a few sentences on what the site is about, its tone and audience.',
      ),
    );
    bot.action('ask:country', (ctx) =>
      this.askText(
        ctx,
        'country',
        '🌍 Type your <b>country</b> (this sets the site language).',
      ),
    );

    // Apply selections.
    bot.action(/^set:type:(.+)$/, (ctx) =>
      this.applyAndReturn(ctx, this.parseType(this.matched(ctx))),
    );
    bot.action(/^set:output:(.+)$/, (ctx) =>
      this.applyAndReturn(ctx, this.parseOutput(this.matched(ctx))),
    );
    bot.action(/^set:pages:(\d+)$/, (ctx) =>
      this.applyAndReturn(ctx, { pageCount: Number(this.matched(ctx)) }),
    );
    bot.action(/^set:imagesource:(.+)$/, (ctx) =>
      this.applyAndReturn(ctx, this.parseImageSource(this.matched(ctx))),
    );
    bot.action(/^set:palette:(.+)$/, (ctx) =>
      this.applyAndReturn(ctx, this.parsePalette(this.matched(ctx))),
    );
    bot.action(/^set:country:(.+)$/, (ctx) =>
      this.applyAndReturn(ctx, { country: this.matched(ctx) }),
    );
    bot.action(/^set:preset:(.+)$/, (ctx) =>
      this.applyPreset(ctx, this.matched(ctx)),
    );

    bot.action('create', (ctx) => this.runCreate(ctx));

    bot.on('text', (ctx) => this.onText(ctx));
  }

  // ---- text input -----------------------------------------------------------

  private async onText(ctx: Context): Promise<void> {
    const chatId = this.chatId(ctx);
    const session = this.sessions.get(chatId);
    const message = ctx.message;
    const text = message && 'text' in message ? message.text.trim() : '';

    if (!session.awaiting) {
      await this.replySettings(ctx);
      return;
    }
    if (!text) return;

    const patch: SettingsPatch =
      session.awaiting === 'subject'
        ? { subject: text }
        : session.awaiting === 'brandName'
          ? // "auto" clears the override so the brand is derived from the subject.
            { brandName: /^auto$/i.test(text) ? '' : text }
          : session.awaiting === 'brief'
            ? { brief: text }
            : { country: text };

    const project = await this.projects.getOrCreateActive(chatId);
    await this.projects.patchSettings(project, patch);
    this.sessions.clear(chatId);
    await this.replySettings(ctx);
  }

  // ---- create ---------------------------------------------------------------

  private async runCreate(ctx: Context): Promise<void> {
    if ('answerCbQuery' in ctx && ctx.callbackQuery) {
      await ctx.answerCbQuery().catch(() => undefined);
    }
    const chatId = this.chatId(ctx);

    if (this.generating.has(chatId)) {
      await ctx.reply('⏳ A generation is already running — hang tight!');
      return;
    }

    const project = await this.projects.getOrCreateActive(chatId);
    const validation = this.projects.validate(project);
    if (!validation.ready) {
      await ctx.reply(
        `🟡 Almost there — please set: <b>${esc(validation.missing.join(', '))}</b>`,
        this.extra(settingsKeyboard(project, false)),
      );
      return;
    }

    this.generating.add(chatId);
    const sent = await ctx.reply('🛠️ <b>Starting generation…</b>', {
      parse_mode: 'HTML',
    });
    const targetChat = sent.chat.id;
    const messageId = sent.message_id;
    const editor = new ProgressEditor((text) =>
      this.safeEdit(targetChat, messageId, text),
    );

    try {
      const summary = await this.generation.generate(project, (snap) =>
        editor.push(progressText(snap)),
      );
      await editor.flush();
      await ctx.reply(summaryText(summary), this.extra(doneKeyboard()));
      await this.sendSiteZip(ctx, summary);
      await this.resetAfterGeneration(ctx, chatId);
    } catch (err) {
      await editor.flush();
      this.logger.error(`generation failed: ${(err as Error).message}`);
      await ctx.reply(`❌ Generation failed: ${esc((err as Error).message)}`, {
        parse_mode: 'HTML',
      });
    } finally {
      this.generating.delete(chatId);
    }
  }

  /** Compress the generated site and deliver it to the chat as a .zip document. */
  private async sendSiteZip(
    ctx: Context,
    summary: GenerationSummary,
  ): Promise<void> {
    try {
      const rootName = basename(summary.outputDir);
      const buffer = await zipDirectory(summary.outputDir, rootName);

      // Telegram's Bot API rejects documents over 50 MB. Rather than let the
      // upload fail with a raw 413, detect the overflow and tell the user
      // plainly — the site is still complete on the server.
      if (buffer.byteLength > TELEGRAM_DOCUMENT_LIMIT) {
        const mb = (buffer.byteLength / (1024 * 1024)).toFixed(1);
        this.logger.warn(`site zip is ${mb} MB — over Telegram's 50 MB limit`);
        await ctx
          .reply(
            `⚠️ Your site is ready, but the packaged download is ${mb} MB — ` +
              "larger than Telegram's 50 MB limit, so I can't send it here. " +
              'The full site is saved on the server and can be retrieved from there.',
          )
          .catch(() => undefined);
        return;
      }

      const filename = `${slugify(summary.siteName, rootName)}.zip`;
      await ctx.replyWithDocument({ source: buffer, filename });
    } catch (err) {
      this.logger.error(`zip delivery failed: ${(err as Error).message}`);
      await ctx
        .reply(
          '⚠️ Your site was generated but I could not package the download. ' +
            'Please try creating it again.',
        )
        .catch(() => undefined);
    }
  }

  /** Clear the chat's UI session and archive the project so the next /create
   *  starts from a clean slate. */
  private async resetAfterGeneration(
    ctx: Context,
    chatId: string,
  ): Promise<void> {
    this.sessions.clear(chatId);
    await this.projects
      .startOver(chatId, String(ctx.from?.id ?? ''))
      .catch((err) =>
        this.logger.warn(`session reset failed: ${(err as Error).message}`),
      );
  }

  // ---- rendering helpers ----------------------------------------------------

  private async editMenu(ctx: Context): Promise<void> {
    await this.ack(ctx);
    const chatId = this.chatId(ctx);
    const project = await this.projects.getOrCreateActive(chatId);
    const { ready } = this.projects.validate(project);
    await this.edit(ctx, menuText(project, ready), mainMenuKeyboard(ready));
  }

  private async editSettings(ctx: Context): Promise<void> {
    await this.ack(ctx);
    const chatId = this.chatId(ctx);
    const project = await this.projects.getOrCreateActive(chatId);
    const v = this.projects.validate(project);
    await this.edit(
      ctx,
      settingsText(project, v.missing),
      settingsKeyboard(project, v.ready),
    );
  }

  private async replySettings(ctx: Context): Promise<void> {
    const chatId = this.chatId(ctx);
    const project = await this.projects.getOrCreateActive(chatId);
    const v = this.projects.validate(project);
    await ctx.reply(
      settingsText(project, v.missing),
      this.extra(settingsKeyboard(project, v.ready)),
    );
  }

  private async openSub(
    ctx: Context,
    title: string,
    keyboard: ReturnType<typeof websiteTypeKeyboard>,
  ): Promise<void> {
    await this.ack(ctx);
    await this.edit(ctx, `⚙️ ${title}`, keyboard);
  }

  private async askText(
    ctx: Context,
    field: 'subject' | 'brandName' | 'brief' | 'country',
    prompt: string,
  ): Promise<void> {
    await this.ack(ctx);
    this.sessions.setAwaiting(this.chatId(ctx), field);
    await this.edit(ctx, prompt, cancelKeyboard());
  }

  private async applyAndReturn(
    ctx: Context,
    patch: SettingsPatch | null,
  ): Promise<void> {
    await this.ack(ctx);
    if (patch) {
      const project = await this.projects.getOrCreateActive(this.chatId(ctx));
      await this.projects.patchSettings(project, patch);
    }
    await this.editSettings(ctx);
  }

  /** Apply a preset — filling subject, brief, type, pages and theme in one tap —
   *  then ask only for the brand name, the single field a preset can't supply.
   *  Country is preserved if already chosen, else defaulted so the project is
   *  immediately ready to create. */
  private async applyPreset(ctx: Context, id: string): Promise<void> {
    await this.ack(ctx);
    const preset = SITE_PRESETS.find((p) => p.id === id);
    if (!preset) {
      await this.editSettings(ctx);
      return;
    }

    const palette = BRAND_PALETTES.find((p) => p.id === preset.paletteId);
    const chatId = this.chatId(ctx);
    const project = await this.projects.getOrCreateActive(chatId);
    const patch: SettingsPatch = {
      subject: preset.subject,
      brief: preset.brief,
      websiteType: preset.websiteType,
      pageCount: preset.pageCount,
      // Leave an already-chosen country/language intact; otherwise default so
      // the preset alone makes the project creatable.
      ...(project.settings.country ? {} : { country: 'United States' }),
      ...(palette
        ? { primaryColor: palette.primary, accentColor: palette.accent }
        : {}),
    };
    await this.projects.patchSettings(project, patch);

    // The only thing a preset can't decide for you — ask for it next.
    this.sessions.setAwaiting(chatId, 'brandName');
    await this.edit(
      ctx,
      `✅ Loaded the <b>${esc(preset.label)}</b> preset.\n\n` +
        '🏷 Now send the <b>company / brand name</b> to show in the logo and ' +
        'copy (or send “auto” to derive it from the subject).',
      cancelKeyboard(),
    );
  }

  // ---- low-level helpers ----------------------------------------------------

  private async validateChat(chatId: string): Promise<{ ready: boolean }> {
    const project = await this.projects.getOrCreateActive(chatId);
    return { ready: this.projects.validate(project).ready };
  }

  private parseType(value: string): SettingsPatch | null {
    return Object.values(WebsiteType).includes(value as WebsiteType)
      ? { websiteType: value as WebsiteType }
      : null;
  }

  private parseOutput(value: string): SettingsPatch | null {
    return Object.values(OutputType).includes(value as OutputType)
      ? { outputType: value as OutputType }
      : null;
  }

  private parseImageSource(value: string): SettingsPatch | null {
    return Object.values(ImageSource).includes(value as ImageSource)
      ? { imageSource: value as ImageSource }
      : null;
  }

  private parsePalette(id: string): SettingsPatch | null {
    const p = BRAND_PALETTES.find((x) => x.id === id);
    return p ? { primaryColor: p.primary, accentColor: p.accent } : null;
  }

  private matched(ctx: Context): string {
    const match = (ctx as Context & { match?: RegExpExecArray }).match;
    return match?.[1] ?? '';
  }

  private chatId(ctx: Context): string {
    return String(ctx.chat?.id ?? ctx.from?.id ?? '');
  }

  private extra(keyboard: { reply_markup?: InlineKeyboardMarkup }): Extra {
    return { parse_mode: 'HTML', reply_markup: keyboard.reply_markup };
  }

  private async ack(ctx: Context): Promise<void> {
    if (ctx.callbackQuery) await ctx.answerCbQuery().catch(() => undefined);
  }

  private async edit(
    ctx: Context,
    text: string,
    keyboard: { reply_markup?: InlineKeyboardMarkup },
  ): Promise<void> {
    try {
      await ctx.editMessageText(text, this.extra(keyboard));
    } catch {
      await ctx.reply(text, this.extra(keyboard)).catch(() => undefined);
    }
  }

  private async safeEdit(
    chatId: number,
    messageId: number,
    text: string,
  ): Promise<void> {
    if (!this.bot) return;
    await this.bot.telegram
      .editMessageText(chatId, messageId, undefined, text, {
        parse_mode: 'HTML',
      })
      .catch(() => undefined);
  }
}

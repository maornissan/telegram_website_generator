import { StepStatus, GenerationStatus } from '../common/enums/generation.enums';
import { IMAGE_SOURCE_LABELS } from '../common/enums/image-source.enum';
import { OUTPUT_TYPE_LABELS } from '../common/enums/output-type.enum';
import { WEBSITE_TYPE_LABELS } from '../common/enums/website-type.enum';
import type { WebsiteProject } from '../projects/entities/website-project.entity';
import type { GenerationProgress, StepView } from '../agents/progress.types';
import type { GenerationSummary } from '../generation/generation.types';

export function esc(s: unknown): string {
  return stringify(s).replace(/[&<>]/g, (c) =>
    c === '&' ? '&amp;' : c === '<' ? '&lt;' : '&gt;',
  );
}

/** Coerce an unknown value to a display string without `[object Object]`. */
export function stringify(value: unknown): string {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  return JSON.stringify(value) ?? '';
}

export function welcomeText(): string {
  return [
    '👋 <b>Welcome to the Website Generator!</b>',
    '',
    'I build a complete, ready-to-serve website for you from a short brief — ',
    'content, images, a logo, and all the pages — using a team of AI agents.',
    '',
    'Here’s how it works:',
    '1️⃣ Open <b>Settings</b> and tell me about your site',
    '2️⃣ Tap <b>Create</b> and watch the agents work in real time',
    '3️⃣ Get your finished website folder with a full summary',
    '',
    'Tap <b>⚙️ Settings</b> to begin.',
  ].join('\n');
}

export function helpText(): string {
  return [
    '<b>How to use me</b>',
    '',
    '• <b>⚡ Quick start</b> — pick one of 5 presets to fill in the subject, ',
    'brief, type and theme instantly; you only add your brand name.',
    '• <b>Settings</b> — or set your subject, website type, country (sets the ',
    'language), number of pages, images, theme, and output format yourself.',
    '• Privacy Policy and Terms pages are always included for free.',
    '• <b>Create</b> unlocks once Subject, Type and Country are set.',
    '• During generation you’ll see live progress for each agent.',
    '',
    'Commands: /start, /settings, /create, /help',
  ].join('\n');
}

export function menuText(project: WebsiteProject, ready: boolean): string {
  const s = project.settings;
  const status = ready
    ? '🟢 Ready to create.'
    : '🟡 A few settings still needed before creating.';
  return [
    '🏠 <b>Main menu</b>',
    '',
    `Project: <b>${esc(s.subject ?? 'Untitled')}</b>`,
    status,
    '',
    'Use <b>⚙️ Settings</b> to edit, or <b>✅ Create</b> when ready.',
  ].join('\n');
}

export function settingsText(
  project: WebsiteProject,
  missing: string[],
): string {
  const s = project.settings;
  const line = (label: string, value: string) => `• <b>${label}:</b> ${value}`;
  const typeLabel = s.websiteType
    ? WEBSITE_TYPE_LABELS[s.websiteType]
    : '<i>not set</i>';
  return [
    '⚙️ <b>Settings</b>',
    '',
    line('Subject', s.subject ? esc(s.subject) : '<i>not set</i>'),
    line(
      'Brand',
      s.brandName ? esc(s.brandName) : '<i>auto (from subject)</i>',
    ),
    line('Type', typeLabel),
    line(
      'Country',
      s.country
        ? `${esc(s.country)} → ${esc(s.languageName)}`
        : '<i>not set</i>',
    ),
    line('Pages', `${s.pageCount} <i>(+ privacy & terms)</i>`),
    line(
      'Images',
      `${IMAGE_SOURCE_LABELS[s.imageSource]} <i>(auto-placed by design)</i>`,
    ),
    line('Output', OUTPUT_TYPE_LABELS[s.outputType]),
    line('Brief', s.brief ? esc(truncate(s.brief, 80)) : '<i>none</i>'),
    '',
    missing.length
      ? `🟡 Still needed: <b>${missing.map(esc).join(', ')}</b>`
      : '🟢 All set — tap <b>Create</b>!',
  ].join('\n');
}

const STEP_ICON: Record<StepStatus, string> = {
  [StepStatus.PENDING]: '⚪️',
  [StepStatus.RUNNING]: '⏳',
  [StepStatus.COMPLETED]: '✅',
  [StepStatus.WARNING]: '⚠️',
  [StepStatus.FAILED]: '❌',
  [StepStatus.SKIPPED]: '⏭️',
};

export function progressText(snapshot: GenerationProgress): string {
  const elapsed = ((Date.now() - snapshot.startedAt) / 1000).toFixed(0);
  const header =
    snapshot.status === GenerationStatus.FAILED
      ? '❌ <b>Generation failed</b>'
      : '🛠️ <b>Generating your website…</b>';
  const lines = snapshot.steps.map((st) => renderStep(st));
  return [header, '', ...lines, '', `⏱️ ${elapsed}s elapsed`].join('\n');
}

function renderStep(st: StepView): string {
  const icon = STEP_ICON[st.status];
  const msg =
    st.status === StepStatus.RUNNING || st.message
      ? ` — <i>${esc(truncate(st.message ?? 'working…', 60))}</i>`
      : '';
  return `${icon} <b>${esc(st.title)}</b>${msg}`;
}

export function summaryText(summary: GenerationSummary): string {
  const seconds = (summary.durationMs / 1000).toFixed(1);
  const providerNote = summary.usedRealProviders
    ? ''
    : '\n<i>ℹ️ Generated with offline mock providers. Add API keys for real copy, photos &amp; logo.</i>';
  const warnings = summary.warnings.length
    ? `\n⚠️ <b>Notes:</b>\n${summary.warnings
        .slice(0, 5)
        .map((w) => `• ${esc(w)}`)
        .join('\n')}`
    : '';

  return [
    '🎉 <b>Your website is ready!</b>',
    '',
    `🏷️ <b>${esc(summary.siteName)}</b> · ${esc(OUTPUT_TYPE_LABELS[summary.outputType])}`,
    `🌐 Language: <b>${esc(summary.language)}</b>`,
    '',
    '📦 <b>What I generated</b>',
    `• 📄 Pages: <b>${summary.contentPages}</b> content + 2 legal = ${summary.totalPages}`,
    `• 🖼 Images: <b>${summary.images}</b> · ${esc(IMAGE_SOURCE_LABELS[summary.imageSource])}`,
    `• 🎨 Logo: <b>${summary.logoGenerated ? 'AI-generated' : 'placeholder'}</b>`,
    `• 🗂️ Total files: <b>${summary.totalFiles}</b>`,
    `• ⏱️ Time: <b>${seconds}s</b>`,
    '',
    '📥 Your full website is attached below as a <b>.zip</b> — download it, ',
    'unzip, and open <code>index.html</code> (or run <code>npx serve .</code>).',
    warnings,
    providerNote,
  ].join('\n');
}

function truncate(s: string, n: number): string {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}
